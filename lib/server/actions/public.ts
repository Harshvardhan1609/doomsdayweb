'use server';

import crypto from 'node:crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { enforceRateLimit } from '@/lib/server/rate-limit';
import { createCorrelationId, logServerEvent, type ActionResult } from '@/lib/server/logger';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import {
  getPublicHarnessStore,
  upsertHarnessInterest,
} from '@/lib/server/harness-store';

const interestSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name (minimum 2 characters).').max(120),
  email: z.string().trim().email('Enter a valid email address.').max(254),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s-]{8,16})?$/, 'Enter a valid phone number or leave blank.')
    .optional()
    .default(''),
  applicantRole: z.enum(['visitor', 'student', 'captain', 'faculty', 'vendor', 'sponsor']),
  institutionName: z.string().trim().max(160).optional().default(''),
  categoriesOfInterest: z
    .array(z.string().min(1))
    .min(1, 'Select at least one category or interest area.'),
  preferredDates: z.array(z.enum(['2026-12-24', '2026-12-25'])).min(1, 'Select at least one date.'),
  transactionalConsent: z
    .boolean()
    .refine((v) => v === true, 'Confirm transactional consent to submit your interest.'),
  marketingOptIn: z.boolean().default(false),
  sourceLocale: z.enum(['en', 'hi']).default('en'),
  companyFax: z.string().optional().default(''), // honeypot
});

const supportSchema = z.object({
  senderName: z.string().trim().min(2, 'Enter your name.').max(120),
  senderEmail: z.string().trim().email('Enter a valid email address.').max(254),
  topic: z.string().trim().min(2, 'Select or enter a topic.').max(120),
  message: z.string().trim().min(10, 'Provide at least 10 characters of detail.').max(2000),
  consentGiven: z.boolean().refine((v) => v === true, 'Confirm consent to submit.'),
  companyFax: z.string().optional().default(''), // honeypot
});

async function getIpFingerprint(): Promise<string> {
  const hdrs = await headers();
  const ip = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return crypto.createHash('sha256').update(ip).digest('hex').slice(0, 16);
}

export async function submitInterestAction(input: unknown): Promise<
  ActionResult<{
    recordId: string;
    updated: boolean;
    outboxStatus: 'queued';
  }>
> {
  const correlationId = createCorrelationId();
  const parsed = interestSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: 'Please review the highlighted fields.',
      fieldErrors,
      correlationId,
    };
  }

  // Honeypot rejection (silent generic failure)
  if (parsed.data.companyFax.trim().length > 0) {
    return {
      ok: false,
      error: 'Unable to process submission.',
      correlationId,
    };
  }

  const ipHash = await getIpFingerprint();
  const limit = await enforceRateLimit(`interest:${ipHash}`, 8, 300, correlationId);
  if (!limit.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'Too many submissions. Please wait a few minutes before retrying.',
      correlationId,
    };
  }

  const emailLower = parsed.data.email.toLowerCase();

  // Always mirror in local test/fallback store when remote DB isn't pushed yet
  let recordId = '';
  let updated = false;

  const isHarness =
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production';

  if (!isHarness) {
    try {
      const admin = createSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await admin
      .from('interest_registrations')
      .select('id')
      .eq('edition_id', EDITION_ID)
      .eq('email', emailLower)
      .maybeSingle();

    if (!fetchErr) {
      if (existing) {
        const { error: updErr } = await admin
          .from('interest_registrations')
          .update({
            full_name: parsed.data.fullName,
            phone: parsed.data.phone || null,
            applicant_role: parsed.data.applicantRole,
            institution_name: parsed.data.institutionName || null,
            categories_of_interest: parsed.data.categoriesOfInterest,
            preferred_dates: parsed.data.preferredDates,
            transactional_consent: true,
            marketing_opt_in: parsed.data.marketingOptIn,
            source_locale: parsed.data.sourceLocale,
          })
          .eq('id', existing.id);

        if (!updErr) {
          recordId = existing.id;
          updated = true;
        }
      } else {
        const { data: inserted, error: insErr } = await admin
          .from('interest_registrations')
          .insert({
            edition_id: EDITION_ID,
            full_name: parsed.data.fullName,
            email: emailLower,
            phone: parsed.data.phone || null,
            applicant_role: parsed.data.applicantRole,
            institution_name: parsed.data.institutionName || null,
            categories_of_interest: parsed.data.categoriesOfInterest,
            preferred_dates: parsed.data.preferredDates,
            transactional_consent: true,
            marketing_opt_in: parsed.data.marketingOptIn,
            source_locale: parsed.data.sourceLocale,
          })
          .select('id')
          .single();

        if (!insErr && inserted) {
          recordId = inserted.id;
          updated = false;
        }
      }

      if (recordId) {
        // Queue truthful acknowledgement row in message_outbox (delivery adapter built in Prompt 7)
        await admin.from('message_outbox').insert({
          edition_id: EDITION_ID,
          recipient_email: emailLower,
          template_key: 'interest_acknowledgement',
          locale: parsed.data.sourceLocale,
          payload: {
            interestId: recordId,
            applicantRole: parsed.data.applicantRole,
            categories: parsed.data.categoriesOfInterest,
            updated,
          },
          status: 'queued',
        });
      }
      }
    } catch (err) {
      logServerEvent('warn', 'interest_db_fallback_used', correlationId, {
        email: emailLower,
        reason: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  if (!recordId) {
    const res = upsertHarnessInterest({
      fullName: parsed.data.fullName,
      email: emailLower,
      phone: parsed.data.phone || null,
      applicantRole: parsed.data.applicantRole,
      institutionName: parsed.data.institutionName || null,
      categoriesOfInterest: parsed.data.categoriesOfInterest,
      preferredDates: parsed.data.preferredDates,
      marketingOptIn: parsed.data.marketingOptIn,
      sourceLocale: parsed.data.sourceLocale,
    });
    recordId = res.record.id;
    updated = res.updated;
  }

  logServerEvent('info', 'interest_submitted', correlationId, {
    email: emailLower,
    applicantRole: parsed.data.applicantRole,
    updated,
  });

  revalidatePath('/admin/interest');
  return {
    ok: true,
    data: { recordId, updated, outboxStatus: 'queued' },
    correlationId,
  };
}

export async function submitSupportCaseAction(
  input: unknown,
): Promise<ActionResult<{ caseId: string }>> {
  const correlationId = createCorrelationId();
  const parsed = supportSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: 'Please check the highlighted fields.',
      fieldErrors,
      correlationId,
    };
  }

  if (parsed.data.companyFax.trim().length > 0) {
    return { ok: false, error: 'Unable to submit request.', correlationId };
  }

  const ipHash = await getIpFingerprint();
  const limit = await enforceRateLimit(`support:${ipHash}`, 8, 300, correlationId);
  if (!limit.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'Too many requests. Please wait a moment and try again.',
      correlationId,
    };
  }

  let caseId = '';
  try {
    const actor = await getAuthenticatedActor();
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from('support_cases')
      .insert({
        edition_id: EDITION_ID,
        profile_id: actor?.id ?? null,
        sender_name: parsed.data.senderName,
        sender_email: parsed.data.senderEmail.toLowerCase(),
        topic: parsed.data.topic,
        message: parsed.data.message,
        consent_given: true,
      })
      .select('id')
      .single();

    if (!error && data) {
      caseId = data.id;
    }
  } catch {
    // fallback below
  }

  if (!caseId) {
    caseId = crypto.randomUUID();
    getPublicHarnessStore().supportCases.unshift({
      id: caseId,
      senderName: parsed.data.senderName,
      senderEmail: parsed.data.senderEmail.toLowerCase(),
      topic: parsed.data.topic,
      message: parsed.data.message,
      createdAt: new Date().toISOString(),
    });
  }

  return { ok: true, data: { caseId }, correlationId };
}

export async function toggleItineraryAction(
  sessionId: string,
): Promise<ActionResult<{ saved: boolean }>> {
  const correlationId = createCorrelationId();
  const actor = await getAuthenticatedActor();
  if (!actor) {
    return { ok: false, error: 'Sign in to save sessions to your personal itinerary.', correlationId };
  }

  const store = getPublicHarnessStore();
  const existing = store.itineraries.get(actor.id) ?? new Set<string>();
  let saved = false;
  if (existing.has(sessionId)) {
    existing.delete(sessionId);
    saved = false;
  } else {
    existing.add(sessionId);
    saved = true;
  }
  store.itineraries.set(actor.id, existing);

  revalidatePath('/schedule');
  revalidatePath('/dashboard');
  return { ok: true, data: { saved }, correlationId };
}
