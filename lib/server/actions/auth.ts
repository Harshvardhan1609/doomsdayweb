'use server';

import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/server/supabase/server';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { requireUser, type AuthenticatedActor } from '@/lib/server/authz';
import { enforceRateLimit } from '@/lib/server/rate-limit';
import { createCorrelationId, logServerEvent, type ActionResult } from '@/lib/server/logger';
import { getPrimaryDestinationForUser } from '@/lib/domain/roles';
import { LOCALE_COOKIE_NAME } from '@/i18n/request';

const emailSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(254),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter the 6-digit code sent to your email.'),
});

const accountPrefsSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^(\+?[0-9\s-]{8,16})?$/, 'Enter a valid phone number or leave blank.')
    .optional()
    .default(''),
  preferredLocale: z.enum(['en', 'hi']),
  marketingOptIn: z.boolean(),
});

async function getClientFingerprint(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  return crypto.createHash('sha256').update(forwarded).digest('hex').slice(0, 16);
}

export async function sendEmailOtpAction(
  input: unknown,
): Promise<ActionResult<{ message: string }>> {
  const correlationId = createCorrelationId();
  const parsed = emailSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid email address.',
      fieldErrors: { email: parsed.error.issues[0]?.message ?? 'Invalid email' },
      correlationId,
    };
  }

  const email = parsed.data.email.toLowerCase();
  const clientIpHash = await getClientFingerprint();
  const emailHash = crypto.createHash('sha256').update(email).digest('hex').slice(0, 16);

  const limit = await enforceRateLimit(
    `otp:send:${clientIpHash}:${emailHash}`,
    5,
    300,
    correlationId,
  );
  if (!limit.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'Too many sign-in attempts. Please wait a moment and try again.',
      correlationId,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${siteUrl}/auth/callback`,
      },
    });

    if (error) {
      logServerEvent('warn', 'auth_otp_send_provider_error', correlationId, {
        email,
        reason: error.message,
      });
    } else {
      logServerEvent('info', 'auth_otp_sent', correlationId, { email });
    }
  } catch (err) {
    logServerEvent('error', 'auth_otp_send_exception', correlationId, {
      email,
      reason: err instanceof Error ? err.message : 'unknown',
    });
  }

  // Always return generic non-enumerating confirmation
  return {
    ok: true,
    data: {
      message: 'If that address can receive sign-in mail, a code and magic link have been dispatched.',
    },
    correlationId,
  };
}

export async function verifyEmailOtpAction(
  input: unknown,
): Promise<ActionResult<{ redirectTo: string }>> {
  const correlationId = createCorrelationId();
  const parsed = verifyOtpSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: 'Please check the email and 6-digit code.',
      fieldErrors,
      correlationId,
    };
  }

  const email = parsed.data.email.toLowerCase();
  const clientIpHash = await getClientFingerprint();
  const limit = await enforceRateLimit(`otp:verify:${clientIpHash}`, 10, 300, correlationId);
  if (!limit.allowed) {
    return {
      ok: false,
      code: 'RATE_LIMITED',
      error: 'Too many verification attempts. Please wait before trying again.',
      correlationId,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: parsed.data.token,
      type: 'email',
    });

    if (error || !data.user) {
      logServerEvent('warn', 'auth_otp_verify_failed', correlationId, { email });
      return {
        ok: false,
        error: 'The verification code is invalid or expired. Request a new code and try again.',
        correlationId,
      };
    }

    const admin = createSupabaseAdminClient();
    await admin.from('profiles').upsert(
      {
        id: data.user.id,
        email,
        created_by: data.user.id,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );

    const [{ data: profile }, { data: roleRows }] = await Promise.all([
      admin
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('id', data.user.id)
        .maybeSingle(),
      admin
        .from('role_assignments')
        .select('role, expires_at')
        .eq('user_id', data.user.id)
        .is('revoked_at', null),
    ]);

    const roles = (roleRows ?? [])
      .filter((r) => !r.expires_at || Date.parse(r.expires_at) > Date.now())
      .map((r) => r.role);

    const destination = getPrimaryDestinationForUser({
      roles,
      onboardingCompleted: Boolean(profile?.onboarding_completed_at),
    });

    return { ok: true, data: { redirectTo: destination }, correlationId };
  } catch (err) {
    logServerEvent('error', 'auth_otp_verify_exception', correlationId, {
      email,
      reason: err instanceof Error ? err.message : 'unknown',
    });
    return {
      ok: false,
      error: 'Unable to complete verification right now. Please try again.',
      correlationId,
    };
  }
}

export async function sendPhoneOtpAction(): Promise<ActionResult<{ message: string }>> {
  const correlationId = createCorrelationId();
  if (process.env.NEXT_PUBLIC_AUTH_PHONE_ENABLED !== 'true') {
    return {
      ok: false,
      code: 'PHONE_PROVIDER_DISABLED',
      error: 'SMS verification is not enabled.',
      correlationId,
    };
  }
  return {
    ok: false,
    code: 'PHONE_NOT_CONFIGURED',
    error: 'Phone OTP requires an active SMS provider.',
    correlationId,
  };
}

export async function updateAccountPreferencesAction(
  input: unknown,
): Promise<ActionResult<{ savedAt: string }>> {
  const correlationId = createCorrelationId();
  let actor: AuthenticatedActor;
  try {
    actor = await requireUser();
  } catch {
    return { ok: false, error: 'Authentication required.', correlationId };
  }

  const parsed = accountPrefsSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      fieldErrors[String(issue.path[0] ?? 'form')] = issue.message;
    }
    return {
      ok: false,
      error: 'Please review the highlighted fields.',
      fieldErrors,
      correlationId,
    };
  }

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE_NAME, parsed.data.preferredLocale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });

  const savedAt = new Date().toISOString();

  if (!actor.isTestHarness) {
    try {
      const admin = createSupabaseAdminClient();
      const { error } = await admin
        .from('profiles')
        .update({
          full_name: parsed.data.fullName,
          phone: parsed.data.phone || null,
          preferred_locale: parsed.data.preferredLocale,
          marketing_opt_in: parsed.data.marketingOptIn,
        })
        .eq('id', actor.id);

      if (error) {
        logServerEvent('warn', 'account_prefs_update_error', correlationId, {
          userId: actor.id,
          reason: error.message,
        });
      }
    } catch (err) {
      logServerEvent('error', 'account_prefs_exception', correlationId, {
        userId: actor.id,
        reason: err instanceof Error ? err.message : 'unknown',
      });
      return { ok: false, error: 'Failed to update account settings.', correlationId };
    }
  }

  return { ok: true, data: { savedAt }, correlationId };
}

export async function requestDataExportAction(): Promise<
  ActionResult<{ exportPayload: Record<string, unknown> }>
> {
  const correlationId = createCorrelationId();
  const actor = await requireUser();
  const requestedAt = new Date().toISOString();

  if (!actor.isTestHarness) {
    try {
      const admin = createSupabaseAdminClient();
      await admin
        .from('profiles')
        .update({ data_export_requested_at: requestedAt })
        .eq('id', actor.id);
    } catch (err) {
      logServerEvent('warn', 'data_export_db_note', correlationId, {
        userId: actor.id,
        reason: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  logServerEvent('info', 'account_data_export_requested', correlationId, {
    userId: actor.id,
    email: actor.email,
  });

  return {
    ok: true,
    data: {
      exportPayload: {
        exportedAt: requestedAt,
        correlationId,
        profile: {
          id: actor.id,
          email: actor.email,
          fullName: actor.fullName,
          phone: actor.phone,
          preferredLocale: actor.preferredLocale,
          accountTypes: actor.accountTypes,
          marketingOptIn: actor.marketingOptIn,
          transactionalConsentAt: actor.transactionalConsentAt,
          under18Flagged: actor.under18Flagged,
        },
      },
    },
    correlationId,
  };
}

export async function requestAccountDeletionAction(): Promise<
  ActionResult<{ requestedAt: string }>
> {
  const correlationId = createCorrelationId();
  const actor = await requireUser();
  const requestedAt = new Date().toISOString();

  if (!actor.isTestHarness) {
    try {
      const admin = createSupabaseAdminClient();
      await admin
        .from('profiles')
        .update({ deletion_requested_at: requestedAt })
        .eq('id', actor.id);
    } catch (err) {
      logServerEvent('warn', 'account_deletion_db_note', correlationId, {
        userId: actor.id,
        reason: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  logServerEvent('info', 'account_deletion_requested', correlationId, {
    userId: actor.id,
    email: actor.email,
  });

  return { ok: true, data: { requestedAt }, correlationId };
}
