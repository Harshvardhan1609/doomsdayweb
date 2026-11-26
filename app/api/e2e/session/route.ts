import { NextResponse } from 'next/server';
import type { AppRole } from '@/lib/database.types';
import { signTestHarnessSession, TEST_HARNESS_COOKIE } from '@/lib/server/test-harness';

export async function POST(request: Request) {
  if (process.env.NODE_ENV === 'production' || process.env.E2E_TEST_HARNESS !== '1') {
    return NextResponse.json({ error: 'Not available' }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    id?: string;
    email?: string;
    fullName?: string;
    roles?: AppRole[];
    aal?: 'aal1' | 'aal2';
    accountTypes?: string[];
    onboardingCompletedAt?: string | null;
    under18Flagged?: boolean;
  };

  const token = signTestHarnessSession({
    id: body.id ?? '99999999-9999-4999-8999-999999999999',
    email: body.email ?? 'e2e@institution.edu.in',
    fullName: body.fullName ?? 'E2E User',
    roles: body.roles ?? [],
    aal: body.aal ?? 'aal1',
    accountTypes: body.accountTypes ?? [],
    onboardingCompletedAt: body.onboardingCompletedAt ?? null,
    under18Flagged: Boolean(body.under18Flagged),
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set(TEST_HARNESS_COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
  });
  return response;
}
