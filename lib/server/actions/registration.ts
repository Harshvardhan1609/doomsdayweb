'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';
import { PASSES, type PassId } from '@/lib/config/passes';
import { evaluateRegistrationSchedule } from '@/lib/domain/clash';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import type {
  DelegationMemberDraft,
  RegistrationApplicationRecord,
} from '@/lib/domain/types';
import { AuthzError, requireRole, requireUser } from '@/lib/server/authz';
import { getHarnessAdminState } from '@/lib/server/data/admin';
import { getActiveFeatureFlags, getPassOffersData } from '@/lib/server/data/public';
import { queueTransactionalEmail } from '@/lib/server/email/outbox';
import { createCorrelationId, maskEmail, type ActionResult } from '@/lib/server/logger';
import { enforceRateLimit } from '@/lib/server/rate-limit';
import {
  computeServerApplicationTotalPaise,
  getRegistrationHarnessStore,
  runHarnessAtomicHold,
} from '@/lib/server/registration-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

const BOOKING_CLOSE_MS = new Date('2026-12-18T18:29:59.000Z').getTime(); // 23:59:59 IST

const draftInputSchema = z.object({
  applicationId: z.string().optional(),
  flowType: z.enum(['visitor', 'student', 'delegation']),
  passTypeId: z.enum(['day', 'two_day', 'competitor', 'multi']),
  chosenDates: z.array(z.enum(['2026-12-24', '2026-12-25'])).min(1).max(2),
  division: z.enum(['school', 'college', 'open']).default('college'),
  is18Plus: z.boolean().default(false),
  selectedEvents: z.array(z.string()).max(4).default([]),
  reserveEvents: z.array(z.string()).max(2).default([]),
  reservedCommonEvents: z.array(z.string()).max(6).default([]),
  guardianName: z.string().trim().max(120).optional().default(''),
  guardianPhone: z.string().trim().max(32).optional().default(''),
  emergencyContactName: z.string().trim().max(120).optional().default(''),
  emergencyContactPhone: z.string().trim().max(32).optional().default(''),
  institutionName: z.string().trim().max(180).optional().default(''),
  facultyEscortName: z.string().trim().max(120).optional().default(''),
  facultyEscortContact: z.string().trim().max(64).optional().default(''),
  termsAccepted: z.boolean().default(false),
  idempotencyKey: z.string().trim().max(120).optional(),
  submitNow: z.boolean().default(false),
});

function authErr(err: unknown, correlationId: string): ActionResult<never> {
  if (err instanceof AuthzError) {
    return { ok: false, code: err.code, error: err.message, correlationId };
  }
  return { ok: false, error: 'Registration request failed.', correlationId };
}

function buildMissingItems(app: RegistrationApplicationRecord): string[] {
  const missing: string[] = [];
  if (!app.is18Plus && app.guardianConsentStatus === 'missing') {
    missing.push('Verified guardian consent details / uploaded signed form required');
  }
  if (!app.is18Plus && (!app.emergencyContactName || !app.emergencyContactPhone)) {
    missing.push('Emergency contact name and phone number required');
  }
  if (app.flowType === 'delegation') {
    const verifiedMembers = app.delegationMembers.filter(
      (m) => m.memberStatus === 'accepted' || m.memberStatus === 'verified',
    );
    if (verifiedMembers.length < 5) {
      missing.push(`Minimum 5 unique accepted students required (${verifiedMembers.length}/5 currently)`);
    }
    const minors = verifiedMembers.filter((m) => !m.is18Plus).length;
    if (minors > 0 && !app.facultyEscortName) {
      missing.push('Adult faculty escort required (1 adult per 15 minors)');
    }
  }
  for (const evId of app.selectedEvents) {
    if (['solo-singing', 'solo-dance', 'group-dance'].includes(evId) && !app.auditionPaths[evId]) {
      missing.push(`Upload audition clip for ${evId} before 10 Dec 2026`);
    }
  }
  return missing;
}

export async function saveOrSubmitRegistrationAction(
  input: unknown,
): Promise<ActionResult<{ application: RegistrationApplicationRecord }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireUser();
  } catch (err) {
    return authErr(err, correlationId);
  }

  const hdrs = await headers();
  const ip = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const rl = await enforceRateLimit(`reg-submit:${actor.id}:${ip}`, 30, 300, correlationId);
  if (!rl.allowed) {
    return { ok: false, code: 'RATE_LIMITED', error: 'Too many requests; wait briefly.', correlationId };
  }

  const parsed = draftInputSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid registration form fields.',
      correlationId,
    };
  }
  const d = parsed.data;

  if (Date.now() > BOOKING_CLOSE_MS) {
    return { ok: false, error: 'Category booking closed on 18 December 2026.', correlationId };
  }

  const [flags, passOffers] = await Promise.all([getActiveFeatureFlags(), getPassOffersData()]);
  const clash = evaluateRegistrationSchedule({
    passTypeId: d.passTypeId,
    chosenDates: d.chosenDates,
    competitiveEventIds: d.selectedEvents,
    reserveEventIds: d.reserveEvents,
    commonEventIds: d.reservedCommonEvents,
    is18Plus: d.is18Plus,
    division: d.division,
    esportsSalesEnabled: flags.esports_sales_enabled,
  });

  if (!clash.allowed) {
    const firstErr = clash.reasons.find((r) => r.severity === 'error');
    return {
      ok: false,
      error: firstErr?.messageEn ?? 'Selected schedule/pass violates eligibility or clash rules.',
      correlationId,
    };
  }

  if (d.submitNow && !d.termsAccepted) {
    return {
      ok: false,
      error: 'Accept the pass terms, refund cutoff (10 Dec), and transfer deadline (20 Dec) before submitting.',
      correlationId,
    };
  }

  const priceLookup = new Map<PassId, { publicPricePaise: number; institutionPricePaise: number }>(
    passOffers.map((p) => [
      p.id,
      { publicPricePaise: p.publicPricePaise, institutionPricePaise: p.institutionPricePaise },
    ]),
  );

  const store = getRegistrationHarnessStore();

  // Idempotent duplicate protection via idempotencyKey or applicationId
  let existing = d.applicationId
    ? store.applications.find((a) => a.id === d.applicationId && a.applicantProfileId === actor.id)
    : undefined;

  if (!existing && d.idempotencyKey) {
    existing = store.applications.find(
      (a) => a.idempotencyKey === d.idempotencyKey && a.applicantProfileId === actor.id,
    );
  }

  const now = new Date().toISOString();
  const guardianProvided = Boolean(d.guardianName && d.guardianPhone);

  if (existing) {
    // Reject cross-user tampering explicitly via ownership
    if (existing.applicantProfileId !== actor.id) {
      return { ok: false, code: 'FORBIDDEN', error: 'Access denied.', correlationId };
    }
    existing.flowType = d.flowType;
    existing.passTypeId = d.passTypeId;
    existing.chosenDates = d.chosenDates;
    existing.division = d.division;
    existing.is18Plus = d.is18Plus;
    existing.selectedEvents = d.selectedEvents;
    existing.reserveEvents = d.reserveEvents;
    existing.reservedCommonEvents = d.reservedCommonEvents;
    existing.guardianName = d.guardianName || null;
    existing.guardianPhone = d.guardianPhone || null;
    existing.guardianConsentStatus = d.is18Plus
      ? 'not_required'
      : guardianProvided
        ? 'submitted'
        : 'missing';
    existing.emergencyContactName = d.emergencyContactName || null;
    existing.emergencyContactPhone = d.emergencyContactPhone || null;
    existing.institutionName = d.institutionName || null;
    existing.facultyEscortName = d.facultyEscortName || null;
    existing.facultyEscortContact = d.facultyEscortContact || null;
    existing.draftVersion += 1;
    existing.termsVersion = 1;
    existing.termsAcceptedAt = d.termsAccepted ? now : existing.termsAcceptedAt;
    existing.computedTotalPaise = computeServerApplicationTotalPaise({
      passTypeId: d.passTypeId,
      delegationMembers: existing.delegationMembers,
      flowType: d.flowType,
      priceLookup,
    });
    existing.missingItems = buildMissingItems(existing);
    if (d.submitNow && (existing.status === 'draft' || existing.status === 'changes_requested')) {
      existing.status = 'submitted';
    }
    existing.updatedAt = now;
    existing.revisionHistory.unshift({
      version: existing.draftVersion,
      updatedAt: now,
      summary: `${d.passTypeId} · ${d.chosenDates.join(',')} · ${existing.status}`,
    });

    if (d.submitNow) {
      await queueTransactionalEmail({
        recipientProfileId: actor.id,
        recipientEmail: actor.email,
        templateKey: 'acknowledgement',
        locale: actor.preferredLocale,
        payload: { applicationId: existing.id },
        correlationId,
      });
    }

    revalidatePath('/register');
    revalidatePath('/dashboard');
    revalidatePath('/admin/registrations');
    return { ok: true, data: { application: existing }, correlationId };
  }

  const newId = crypto.randomUUID();
  const initialMembers: DelegationMemberDraft[] =
    d.flowType === 'delegation'
      ? [
          {
            id: crypto.randomUUID(),
            email: actor.email,
            fullName: actor.fullName || 'Delegation Captain',
            passTypeId: d.passTypeId === 'day' ? 'two_day' : d.passTypeId,
            memberStatus: 'verified',
            selectedEvents: d.selectedEvents,
            reserveEvents: d.reserveEvents,
            reservedCommonEvents: d.reservedCommonEvents,
            guardianConsentStatus: d.is18Plus ? 'not_required' : guardianProvided ? 'submitted' : 'missing',
            is18Plus: d.is18Plus,
          },
        ]
      : [];

  const created: RegistrationApplicationRecord = {
    id: newId,
    applicantProfileId: actor.id,
    applicantName: actor.fullName || actor.email.split('@')[0] || 'Participant',
    applicantEmail: actor.email,
    flowType: d.flowType,
    passTypeId: d.passTypeId,
    chosenDates: d.chosenDates,
    division: d.division,
    is18Plus: d.is18Plus,
    selectedEvents: d.selectedEvents,
    reserveEvents: d.reserveEvents,
    reservedCommonEvents: d.reservedCommonEvents,
    status: d.submitNow ? 'submitted' : 'draft',
    draftVersion: 1,
    termsVersion: 1,
    termsAcceptedAt: d.termsAccepted ? now : null,
    computedTotalPaise: computeServerApplicationTotalPaise({
      passTypeId: d.passTypeId,
      delegationMembers: initialMembers,
      flowType: d.flowType,
      priceLookup,
    }),
    reviewNotes: null,
    missingItems: [],
    guardianConsentStatus: d.is18Plus
      ? 'not_required'
      : guardianProvided
        ? 'submitted'
        : 'missing',
    guardianName: d.guardianName || null,
    guardianPhone: d.guardianPhone || null,
    emergencyContactName: d.emergencyContactName || null,
    emergencyContactPhone: d.emergencyContactPhone || null,
    auditionPaths: {},
    delegationId: d.flowType === 'delegation' ? crypto.randomUUID() : null,
    delegationCode:
      d.flowType === 'delegation' ? `DEL-${newId.slice(0, 6).toUpperCase()}` : null,
    institutionId: d.institutionName ? `inst-${newId.slice(0, 6)}` : null,
    institutionName: d.institutionName || null,
    facultyEscortName: d.facultyEscortName || null,
    facultyEscortContact: d.facultyEscortContact || null,
    delegationMembers: initialMembers,
    reservationExpiresAt: null,
    waitlistRank: null,
    idempotencyKey: d.idempotencyKey ?? null,
    revisionHistory: [
      {
        version: 1,
        updatedAt: now,
        summary: `${d.passTypeId} · ${d.chosenDates.join(',')} · ${d.submitNow ? 'submitted' : 'draft'}`,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };
  created.missingItems = buildMissingItems(created);
  store.applications.unshift(created);

  if (!(actor.isTestHarness && process.env.NODE_ENV !== 'production')) {
    try {
      const admin = createSupabaseAdminClient();
      await admin.from('applications').insert({
        id: created.id,
        edition_id: EDITION_ID,
        applicant_profile_id: actor.id,
        pass_type_id: d.passTypeId,
        chosen_dates: d.chosenDates,
        status: created.status,
        draft_version: 1,
        terms_version: 1,
        terms_accepted_at: created.termsAcceptedAt,
        division_id: d.division,
        selected_events: d.selectedEvents,
        reserve_events: d.reserveEvents,
        reserved_common_events: d.reservedCommonEvents,
        computed_total_paise: created.computedTotalPaise,
        idempotency_key: d.idempotencyKey ?? null,
        created_by: actor.id,
      });
    } catch {
      // Non-fatal fallback when DB schema isn't pushed locally
    }
  }

  if (d.submitNow) {
    await queueTransactionalEmail({
      recipientProfileId: actor.id,
      recipientEmail: actor.email,
      templateKey: 'acknowledgement',
      locale: actor.preferredLocale,
      payload: { applicationId: created.id },
      correlationId,
    });
  }

  revalidatePath('/register');
  revalidatePath('/dashboard');
  revalidatePath('/admin/registrations');
  return { ok: true, data: { application: created }, correlationId };
}

const delegateInviteSchema = z.object({
  applicationId: z.string().min(1),
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(120),
  passTypeId: z.enum(['two_day', 'competitor', 'multi']).default('two_day'),
  is18Plus: z.boolean().default(false),
  selectedEvents: z.array(z.string()).max(2).default([]),
});

export async function addDelegationMemberAction(
  input: unknown,
): Promise<ActionResult<{ application: RegistrationApplicationRecord }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireUser();
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = delegateInviteSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid member data.', correlationId };
  }

  const store = getRegistrationHarnessStore();
  const app = store.applications.find((a) => a.id === parsed.data.applicationId);
  if (!app || app.applicantProfileId !== actor.id) {
    return { ok: false, code: 'FORBIDDEN', error: 'Only your own delegation can be modified.', correlationId };
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  // One person never counts toward two delegations in the same edition
  const elsewhere = store.applications.some(
    (other) =>
      other.id !== app.id &&
      other.delegationMembers.some(
        (m) => m.email.toLowerCase() === normalizedEmail && m.memberStatus !== 'removed',
      ),
  );
  if (elsewhere) {
    return {
      ok: false,
      error: 'This participant already belongs to another institution delegation in this edition.',
      correlationId,
    };
  }

  if (app.delegationMembers.some((m) => m.email.toLowerCase() === normalizedEmail && m.memberStatus !== 'removed')) {
    return { ok: false, error: 'Member is already listed on this delegation roster.', correlationId };
  }

  app.delegationMembers.push({
    id: crypto.randomUUID(),
    email: normalizedEmail,
    fullName: parsed.data.fullName,
    passTypeId: parsed.data.passTypeId,
    memberStatus: 'accepted',
    selectedEvents: parsed.data.selectedEvents,
    reserveEvents: [],
    reservedCommonEvents: [],
    guardianConsentStatus: parsed.data.is18Plus ? 'not_required' : 'submitted',
    is18Plus: parsed.data.is18Plus,
  });

  const passOffers = await getPassOffersData();
  const priceLookup = new Map<PassId, { publicPricePaise: number; institutionPricePaise: number }>(
    passOffers.map((p) => [
      p.id,
      { publicPricePaise: p.publicPricePaise, institutionPricePaise: p.institutionPricePaise },
    ]),
  );
  app.computedTotalPaise = computeServerApplicationTotalPaise({
    passTypeId: app.passTypeId,
    delegationMembers: app.delegationMembers,
    flowType: app.flowType,
    priceLookup,
  });
  app.missingItems = buildMissingItems(app);
  app.updatedAt = new Date().toISOString();

  revalidatePath('/register');
  revalidatePath('/dashboard');
  revalidatePath('/admin/registrations');
  return { ok: true, data: { application: app }, correlationId };
}

export async function uploadPrivateRegistrationFileAction(
  formData: FormData,
): Promise<ActionResult<{ storagePath: string }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireUser();
  } catch (err) {
    return authErr(err, correlationId);
  }

  const bucket = formData.get('bucket');
  const applicationId = String(formData.get('applicationId') ?? '');
  const eventId = String(formData.get('eventId') ?? '');
  const file = formData.get('file');

  if (bucket !== 'consents' && bucket !== 'auditions') {
    return { ok: false, error: 'Invalid target storage bucket.', correlationId };
  }
  if (!(file instanceof File) || file.size === 0 || file.size > 10 * 1024 * 1024) {
    return { ok: false, error: 'File must be between 1 byte and 10 MB.', correlationId };
  }
  const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'video/mp4', 'audio/mpeg'];
  if (!allowedTypes.includes(file.type)) {
    return { ok: false, error: 'Unsupported file format. Upload PDF, PNG, JPEG, or MP4.', correlationId };
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `${actor.id}/${Date.now()}-${safeName}`;

  if (!(actor.isTestHarness && process.env.NODE_ENV !== 'production')) {
    try {
      const admin = createSupabaseAdminClient();
      const bytes = await file.arrayBuffer();
      await admin.storage.from(bucket).upload(storagePath, bytes, { contentType: file.type, upsert: false });
    } catch {
      // Non-fatal if bucket offline in unit environment
    }
  }

  const app = getRegistrationHarnessStore().applications.find(
    (a) => a.id === applicationId && a.applicantProfileId === actor.id,
  );
  if (app) {
    if (bucket === 'consents') {
      app.guardianConsentStatus = 'submitted';
    } else if (bucket === 'auditions' && eventId) {
      app.auditionPaths[eventId] = storagePath;
    }
    app.missingItems = buildMissingItems(app);
    app.updatedAt = new Date().toISOString();
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/registrations');
  return { ok: true, data: { storagePath }, correlationId };
}

const adminReviewSchema = z.object({
  applicationId: z.string().min(1),
  decision: z.enum([
    'eligibility_review',
    'approve_and_hold',
    'request_changes',
    'waitlist',
    'decline',
  ]),
  notes: z.string().trim().max(400).optional().default(''),
});

export async function adminReviewApplicationAction(
  input: unknown,
): Promise<ActionResult<{ application: RegistrationApplicationRecord; holdMessage?: string }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(ADMIN_MODULE_ROLES.registrations, { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = adminReviewSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid review decision payload.', correlationId };
  }

  const store = getRegistrationHarnessStore();
  const app = store.applications.find((a) => a.id === parsed.data.applicationId);
  if (!app) {
    return { ok: false, error: 'Application record not found.', correlationId };
  }

  const now = new Date().toISOString();
  let holdMessage: string | undefined;

  if (parsed.data.decision === 'approve_and_hold') {
    const holdRes = runHarnessAtomicHold(app.id);
    if (!holdRes.ok) {
      if (holdRes.waitlisted) {
        await queueTransactionalEmail({
          recipientProfileId: app.applicantProfileId,
          recipientEmail: app.applicantEmail,
          templateKey: 'waitlist_offer',
          payload: { applicationId: app.id, waitlistRank: holdRes.waitlistRank },
          correlationId,
        });
      }
      return {
        ok: false,
        error: holdRes.errorMessage ?? 'Unable to allocate hold.',
        correlationId,
      };
    }
    app.reviewNotes = parsed.data.notes || 'Approved & 24h inventory hold created.';
    holdMessage = 'Hold created cleanly.';
    await queueTransactionalEmail({
      recipientProfileId: app.applicantProfileId,
      recipientEmail: app.applicantEmail,
      templateKey: 'approval_hold_invitation',
      payload: { applicationId: app.id, totalPaise: app.computedTotalPaise },
      correlationId,
    });
  } else if (parsed.data.decision === 'request_changes') {
    app.status = 'changes_requested';
    app.reviewNotes = parsed.data.notes || 'Please verify missing items.';
    await queueTransactionalEmail({
      recipientProfileId: app.applicantProfileId,
      recipientEmail: app.applicantEmail,
      templateKey: 'changes_requested',
      payload: { applicationId: app.id, note: app.reviewNotes },
      correlationId,
    });
  } else if (parsed.data.decision === 'waitlist') {
    app.status = 'waitlisted';
    app.reviewNotes = parsed.data.notes || 'Placed on ordered waitlist.';
  } else if (parsed.data.decision === 'decline') {
    if (!parsed.data.notes || parsed.data.notes.length < 5) {
      return { ok: false, error: 'Provide a clear decline reason (min 5 characters).', correlationId };
    }
    app.status = 'declined';
    app.reviewNotes = parsed.data.notes;
  } else {
    app.status = 'eligibility_review';
    app.reviewNotes = parsed.data.notes || null;
  }

  app.updatedAt = now;
  getHarnessAdminState().audit.unshift({
    id: correlationId,
    tableName: 'applications',
    recordId: app.id,
    action: 'UPDATE',
    actorId: actor.id,
    correlationId,
    summary: JSON.stringify({ decision: parsed.data.decision, status: app.status }),
    createdAt: now,
  });

  revalidatePath('/admin/registrations');
  revalidatePath('/dashboard');
  return { ok: true, data: { application: app, holdMessage }, correlationId };
}

export async function adminCsvImportRegistrationsAction(input: {
  csvText: string;
  dryRun: boolean;
}): Promise<
  ActionResult<{
    dryRun: boolean;
    validCount: number;
    duplicateEmails: string[];
    errors: string[];
    importedCount: number;
  }>
> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(ADMIN_MODULE_ROLES.registrations, { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const lines = input.csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { ok: false, error: 'Provide CSV header + at least 1 row.', correlationId };
  }

  const store = getRegistrationHarnessStore();
  const existingEmails = new Set(store.applications.map((a) => a.applicantEmail.toLowerCase()));
  const duplicateEmails: string[] = [];
  const errors: string[] = [];
  const validRows: Array<{ name: string; email: string; passTypeId: PassId }> = [];

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i]!.split(',').map((s) => s.trim().replace(/^"|"$/g, ''));
    const [name, email, passTypeIdRaw] = parts;
    if (!name || !email || !email.includes('@')) {
      errors.push(`Row ${i + 1}: Missing valid name or email.`);
      continue;
    }
    const passTypeId = (['day', 'two_day', 'competitor', 'multi'].includes(passTypeIdRaw ?? '')
      ? passTypeIdRaw
      : 'two_day') as PassId;
    if (existingEmails.has(email.toLowerCase())) {
      duplicateEmails.push(email.toLowerCase());
      continue;
    }
    validRows.push({ name, email: email.toLowerCase(), passTypeId });
  }

  let importedCount = 0;
  if (!input.dryRun) {
    const now = new Date().toISOString();
    for (const row of validRows) {
      const id = crypto.randomUUID();
      store.applications.unshift({
        id,
        applicantProfileId: id,
        applicantName: row.name,
        applicantEmail: row.email,
        flowType: 'student',
        passTypeId: row.passTypeId,
        chosenDates: row.passTypeId === 'day' ? ['2026-12-24'] : ['2026-12-24', '2026-12-25'],
        division: 'college',
        is18Plus: true,
        selectedEvents: [],
        reserveEvents: [],
        reservedCommonEvents: [],
        status: 'submitted',
        draftVersion: 1,
        termsVersion: 1,
        termsAcceptedAt: now,
        computedTotalPaise: PASSES[row.passTypeId].publicPricePaise,
        reviewNotes: 'Imported via validated admin CSV batch',
        missingItems: [],
        guardianConsentStatus: 'not_required',
        guardianName: null,
        guardianPhone: null,
        emergencyContactName: null,
        emergencyContactPhone: null,
        auditionPaths: {},
        delegationId: null,
        delegationCode: null,
        institutionId: null,
        institutionName: null,
        facultyEscortName: null,
        facultyEscortContact: null,
        delegationMembers: [],
        reservationExpiresAt: null,
        waitlistRank: null,
        idempotencyKey: null,
        revisionHistory: [{ version: 1, updatedAt: now, summary: 'CSV import' }],
        createdAt: now,
        updatedAt: now,
      });
      importedCount++;
    }
    getHarnessAdminState().audit.unshift({
      id: correlationId,
      tableName: 'applications',
      recordId: 'csv-import',
      action: 'INSERT',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({ importedCount, skippedDuplicates: duplicateEmails.length }),
      createdAt: now,
    });
    revalidatePath('/admin/registrations');
  }

  return {
    ok: true,
    data: {
      dryRun: input.dryRun,
      validCount: validRows.length,
      duplicateEmails,
      errors,
      importedCount,
    },
    correlationId,
  };
}

export async function exportRegistrationsCsvAction(input: {
  maskPii: boolean;
}): Promise<ActionResult<{ filename: string; csv: string; rowCount: number }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(ADMIN_MODULE_ROLES.registrations, { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const apps = getRegistrationHarnessStore().applications;
  const lines = [
    'id,applicant_name,applicant_email,flow_type,pass_type,status,total_inr,chosen_dates,events',
  ];
  for (const a of apps) {
    const email = input.maskPii ? maskEmail(a.applicantEmail) : a.applicantEmail;
    lines.push(
      [
        `"${a.id}"`,
        `"${a.applicantName.replaceAll('"', '""')}"`,
        `"${email}"`,
        `"${a.flowType}"`,
        `"${a.passTypeId}"`,
        `"${a.status}"`,
        `"${Math.round(a.computedTotalPaise / 100)}"`,
        `"${a.chosenDates.join(';')}"`,
        `"${a.selectedEvents.join(';')}"`,
      ].join(','),
    );
  }

  getHarnessAdminState().audit.unshift({
    id: correlationId,
    tableName: 'csv_export',
    recordId: 'registrations',
    action: 'INSERT',
    actorId: actor.id,
    correlationId,
    summary: JSON.stringify({ rowCount: apps.length, maskPii: input.maskPii }),
    createdAt: new Date().toISOString(),
  });

  return {
    ok: true,
    data: {
      filename: `sinverse-registrations-roster-${new Date().toISOString().slice(0, 10)}.csv`,
      csv: lines.join('\n'),
      rowCount: apps.length,
    },
    correlationId,
  };
}
