'use server';

import { cookies } from 'next/headers';
import { z } from 'zod';
import type { Json } from '@/lib/database.types';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { requireUser, type AuthenticatedActor } from '@/lib/server/authz';
import { createCorrelationId, logServerEvent, type ActionResult } from '@/lib/server/logger';
import { signTestHarnessSession, TEST_HARNESS_COOKIE } from '@/lib/server/test-harness';

const ACCOUNT_TYPES = [
  'visitor',
  'student',
  'captain',
  'faculty',
  'volunteer',
  'vendor',
  'sponsor',
] as const;

const onboardingSchema = z.object({
  accountTypes: z
    .array(z.enum(ACCOUNT_TYPES))
    .min(1, 'Select at least one way you are joining.'),
  fullName: z.string().trim().min(2, 'Enter your full name (minimum 2 characters).').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s-]{8,16})?$/, 'Enter a valid phone number or leave blank.')
    .optional()
    .default(''),
  institutionId: z.string().uuid().optional().or(z.literal('')).default(''),
  newInstitutionName: z.string().trim().max(160).optional().default(''),
  newInstitutionType: z
    .enum(['school', 'college', 'training_institute', 'other'])
    .optional()
    .default('school'),
  division: z.enum(['school', 'college', 'open']),
  classOrCourse: z.string().trim().max(120).optional().default(''),
  ageBand: z.enum(['under_14', '14_17', '18_plus']),
  is18Plus: z.boolean(),
  transactionalConsent: z
    .boolean()
    .refine((v) => v === true, 'Confirm transactional consent to continue.'),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;

function slugifyInstitution(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'inst'}-${Date.now().toString(36)}`;
}

export async function saveOnboardingDraftAction(
  step: number,
  draft: Partial<OnboardingInput>,
): Promise<ActionResult<{ savedAt: string }>> {
  const correlationId = createCorrelationId();
  let actor: AuthenticatedActor;
  try {
    actor = await requireUser();
  } catch {
    return { ok: false, error: 'Authentication required.', correlationId };
  }

  const savedAt = new Date().toISOString();

  if (!actor.isTestHarness) {
    try {
      const admin = createSupabaseAdminClient();
      await admin
        .from('profiles')
        .update({
          onboarding_step: Math.max(1, Math.min(3, step)),
          onboarding_draft: draft as unknown as Json,
        })
        .eq('id', actor.id);
    } catch (err) {
      logServerEvent('warn', 'onboarding_draft_save_note', correlationId, {
        userId: actor.id,
        reason: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  return { ok: true, data: { savedAt }, correlationId };
}

export async function completeOnboardingAction(
  input: unknown,
): Promise<ActionResult<{ redirectTo: string; under18Flagged: boolean }>> {
  const correlationId = createCorrelationId();
  let actor: AuthenticatedActor;
  try {
    actor = await requireUser();
  } catch {
    return { ok: false, error: 'Authentication required.', correlationId };
  }

  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: 'Please review the highlighted fields before continuing.',
      fieldErrors,
      correlationId,
    };
  }

  const data = parsed.data;
  const needsInstitution =
    data.accountTypes.includes('student') ||
    data.accountTypes.includes('captain') ||
    data.accountTypes.includes('faculty');

  if (needsInstitution && !data.institutionId && !data.newInstitutionName.trim()) {
    return {
      ok: false,
      error: 'Select an existing institution or enter your school/college name.',
      fieldErrors: {
        newInstitutionName: 'Enter or select your institution name.',
      },
      correlationId,
    };
  }

  const under18Flagged = data.ageBand !== '18_plus' || !data.is18Plus;
  const completedAt = new Date().toISOString();

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const cookieStore = await cookies();
    const updatedToken = signTestHarnessSession({
      id: actor.id,
      email: actor.email,
      fullName: data.fullName,
      roles: actor.roles,
      aal: actor.aal,
      accountTypes: data.accountTypes,
      onboardingCompletedAt: completedAt,
      under18Flagged,
    });
    cookieStore.set(TEST_HARNESS_COOKIE, updatedToken, {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
    });
    return {
      ok: true,
      data: { redirectTo: '/dashboard', under18Flagged },
      correlationId,
    };
  }

  try {
    const admin = createSupabaseAdminClient();
    let resolvedInstitutionId: string | null = data.institutionId || null;

    if (!resolvedInstitutionId && data.newInstitutionName.trim()) {
      const { data: createdInst, error: instErr } = await admin
        .from('institutions')
        .insert({
          slug: slugifyInstitution(data.newInstitutionName),
          name: data.newInstitutionName.trim(),
          institution_type: data.newInstitutionType,
          verification_status: 'pending',
          created_by: actor.id,
        })
        .select('id')
        .single();

      if (instErr) {
        logServerEvent('warn', 'onboarding_institution_create_failed', correlationId, {
          userId: actor.id,
          reason: instErr.message,
        });
      } else if (createdInst) {
        resolvedInstitutionId = createdInst.id;
      }
    }

    const { error: profileErr } = await admin
      .from('profiles')
      .update({
        full_name: data.fullName,
        phone: data.phone || null,
        account_types: data.accountTypes,
        transactional_consent_at: actor.transactionalConsentAt ?? completedAt,
        onboarding_completed_at: completedAt,
        onboarding_step: 3,
        under_18_flagged: under18Flagged,
        onboarding_draft: data as unknown as Json,
      })
      .eq('id', actor.id);

    if (profileErr) {
      logServerEvent('error', 'onboarding_profile_update_failed', correlationId, {
        userId: actor.id,
        reason: profileErr.message,
      });
      return {
        ok: false,
        error: 'Unable to save your onboarding details. Please try again.',
        correlationId,
      };
    }

    await admin.from('participant_profiles').upsert(
      {
        profile_id: actor.id,
        institution_id: resolvedInstitutionId,
        division: data.division,
        class_or_course: data.classOrCourse || null,
        age_band: data.ageBand,
        is_18_plus: !under18Flagged,
        created_by: actor.id,
      },
      { onConflict: 'profile_id' },
    );

    if (resolvedInstitutionId) {
      const memberRole = data.accountTypes.includes('faculty')
        ? 'faculty_coordinator'
        : data.accountTypes.includes('captain')
          ? 'captain'
          : 'student';

      await admin.from('institution_memberships').upsert(
        {
          institution_id: resolvedInstitutionId,
          profile_id: actor.id,
          member_role: memberRole,
          status: 'pending',
          created_by: actor.id,
        },
        { onConflict: 'institution_id,profile_id' },
      );
    }

    return {
      ok: true,
      data: { redirectTo: '/dashboard', under18Flagged },
      correlationId,
    };
  } catch (err) {
    logServerEvent('error', 'onboarding_complete_exception', correlationId, {
      userId: actor.id,
      reason: err instanceof Error ? err.message : 'unknown',
    });
    return {
      ok: false,
      error: 'Unable to save your onboarding details right now.',
      correlationId,
    };
  }
}
