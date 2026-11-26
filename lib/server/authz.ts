import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import type { AppRole } from '@/lib/database.types';
import { createSupabaseServerClient } from '@/lib/server/supabase/server';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { hasAnyAllowedRole } from '@/lib/domain/roles';
import type { AssuranceLevel, AuthenticatedActor } from '@/lib/domain/types';
import { readTestHarnessUser } from '@/lib/server/test-harness';

export type { AssuranceLevel, AuthenticatedActor };

export class AuthzError extends Error {
  readonly status: 401 | 403;
  readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'MFA_REQUIRED';

  constructor(
    status: 401 | 403,
    code: 'UNAUTHENTICATED' | 'FORBIDDEN' | 'MFA_REQUIRED',
    message: string,
  ) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Resolves the verified server-side user via supabase.auth.getUser() (never getSession alone).
 * Returns null when unauthenticated.
 */
export async function getAuthenticatedActor(): Promise<AuthenticatedActor | null> {
  if (typeof window !== 'undefined') {
    throw new Error('authz helpers must never execute in the browser');
  }

  // Strictly non-production test harness for deterministic Playwright/unit verification
  if (process.env.NODE_ENV !== 'production' && process.env.E2E_TEST_HARNESS === '1') {
    const cookieStore = await cookies();
    const harnessActor = readTestHarnessUser(cookieStore);
    if (harnessActor) return harnessActor;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) return null;

    let aal: AssuranceLevel = 'aal1';
    try {
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aalData?.currentLevel === 'aal2') {
        aal = 'aal2';
      }
    } catch {
      aal = 'aal1';
    }

    const admin = createSupabaseAdminClient();
    const [{ data: profile }, { data: roleRows }] = await Promise.all([
      admin
        .from('profiles')
        .select(
          'id, email, full_name, phone, preferred_locale, account_types, marketing_opt_in, transactional_consent_at, onboarding_completed_at, onboarding_step, under_18_flagged',
        )
        .eq('id', user.id)
        .maybeSingle(),
      admin
        .from('role_assignments')
        .select('role, expires_at, revoked_at')
        .eq('user_id', user.id)
        .is('revoked_at', null),
    ]);

    const nowMs = Date.now();
    const activeRoles: AppRole[] = (roleRows ?? [])
      .filter((r) => !r.expires_at || Date.parse(r.expires_at) > nowMs)
      .map((r) => r.role);

    const typedProfile = profile as {
      full_name?: string;
      phone?: string | null;
      preferred_locale?: string;
      account_types?: string[];
      marketing_opt_in?: boolean;
      transactional_consent_at?: string | null;
      onboarding_completed_at?: string | null;
      onboarding_step?: number;
      under_18_flagged?: boolean;
    } | null;

    return {
      id: user.id,
      email: user.email ?? '',
      fullName: typedProfile?.full_name ?? '',
      phone: typedProfile?.phone ?? null,
      preferredLocale: typedProfile?.preferred_locale === 'hi' ? 'hi' : 'en',
      accountTypes: typedProfile?.account_types ?? [],
      marketingOptIn: Boolean(typedProfile?.marketing_opt_in),
      transactionalConsentAt: typedProfile?.transactional_consent_at ?? null,
      onboardingCompletedAt: typedProfile?.onboarding_completed_at ?? null,
      onboardingStep: typedProfile?.onboarding_step ?? 1,
      under18Flagged: Boolean(typedProfile?.under_18_flagged),
      roles: activeRoles,
      aal,
      isStaff: activeRoles.length > 0,
    };
  } catch {
    return null;
  }
}

export async function requireUser(options?: { redirectToLogin?: boolean }): Promise<AuthenticatedActor> {
  const actor = await getAuthenticatedActor();
  if (!actor) {
    if (options?.redirectToLogin) {
      redirect('/login');
    }
    throw new AuthzError(401, 'UNAUTHENTICATED', 'Authentication required');
  }
  return actor;
}

export async function requireRole(
  allowedRoles: readonly AppRole[],
  options: { requireMfa?: boolean; redirectOnFailure?: boolean; nextPath?: string } = {
    requireMfa: true,
    redirectOnFailure: false,
  },
): Promise<AuthenticatedActor> {
  const actor = await requireUser({ redirectToLogin: options.redirectOnFailure });
  const requireMfa = options.requireMfa ?? true;

  if (!hasAnyAllowedRole(actor.roles, allowedRoles)) {
    if (options.redirectOnFailure) {
      redirect('/forbidden');
    }
    throw new AuthzError(403, 'FORBIDDEN', 'Insufficient role permissions');
  }

  if (requireMfa && actor.aal !== 'aal2') {
    if (options.redirectOnFailure) {
      const nextParam = options.nextPath ? `?next=${encodeURIComponent(options.nextPath)}` : '';
      redirect(`/mfa${nextParam}`);
    }
    throw new AuthzError(403, 'MFA_REQUIRED', 'Staff session requires TOTP MFA (AAL2)');
  }

  return actor;
}

export function requireOwnership(
  actor: AuthenticatedActor,
  ownerProfileId: string,
  allowedBypassRoles: readonly AppRole[] = ['super_admin', 'director'],
): void {
  if (actor.id === ownerProfileId) return;
  if (actor.aal === 'aal2' && hasAnyAllowedRole(actor.roles, allowedBypassRoles)) return;
  throw new AuthzError(403, 'FORBIDDEN', 'Resource ownership check failed');
}
