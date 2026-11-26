import crypto from 'node:crypto';
import type { ReadonlyRequestCookies } from 'next/dist/server/web/spec-extension/adapters/request-cookies';
import type { AppRole } from '@/lib/database.types';
import type { AuthenticatedActor, AssuranceLevel } from '@/lib/server/authz';

export const TEST_HARNESS_COOKIE = 'sinverse_e2e_session';

interface HarnessSessionPayload {
  id: string;
  email: string;
  fullName: string;
  roles: AppRole[];
  aal: AssuranceLevel;
  accountTypes: string[];
  onboardingCompletedAt: string | null;
  under18Flagged: boolean;
}

function getSecret(): string {
  return process.env.E2E_HARNESS_SECRET || 'sinverse-local-e2e-harness-only-never-prod';
}

export function signTestHarnessSession(payload: HarnessSessionPayload): string {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Test harness cannot be used in production');
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyTestHarnessSession(token: string | undefined): HarnessSessionPayload | null {
  if (process.env.NODE_ENV === 'production' || process.env.E2E_TEST_HARNESS !== '1') {
    return null;
  }
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expected = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as HarnessSessionPayload;
  } catch {
    return null;
  }
}

export function readTestHarnessUser(cookieStore: ReadonlyRequestCookies): AuthenticatedActor | null {
  const token = cookieStore.get(TEST_HARNESS_COOKIE)?.value;
  const payload = verifyTestHarnessSession(token);
  if (!payload) return null;

  return {
    id: payload.id,
    email: payload.email,
    fullName: payload.fullName,
    phone: null,
    preferredLocale: 'en',
    accountTypes: payload.accountTypes,
    marketingOptIn: false,
    transactionalConsentAt: '2026-11-26T00:00:00.000Z',
    onboardingCompletedAt: payload.onboardingCompletedAt,
    onboardingStep: payload.onboardingCompletedAt ? 3 : 1,
    under18Flagged: payload.under18Flagged,
    roles: payload.roles,
    aal: payload.aal,
    isStaff: payload.roles.length > 0,
    isTestHarness: true,
  };
}
