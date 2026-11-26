import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/server/supabase/server';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { getPrimaryDestinationForUser } from '@/lib/domain/roles';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type') as EmailOtpType | null;
  const nextParam = url.searchParams.get('next');

  const supabase = await createSupabaseServerClient();

  if (code) {
    await supabase.auth.exchangeCodeForSession(code);
  } else if (tokenHash && type) {
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL('/login?error=callback', request.url));
  }

  let destination = nextParam && nextParam.startsWith('/') ? nextParam : '/onboarding';

  try {
    const admin = createSupabaseAdminClient();
    await admin.from('profiles').upsert(
      {
        id: user.id,
        email: user.email ?? `${user.id}@pending.local`,
        created_by: user.id,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    );

    const [{ data: profile }, { data: roleRows }] = await Promise.all([
      admin
        .from('profiles')
        .select('onboarding_completed_at')
        .eq('id', user.id)
        .maybeSingle(),
      admin
        .from('role_assignments')
        .select('role, expires_at')
        .eq('user_id', user.id)
        .is('revoked_at', null),
    ]);

    const roles = (roleRows ?? [])
      .filter((r) => !r.expires_at || Date.parse(r.expires_at) > Date.now())
      .map((r) => r.role);

    if (!nextParam || !nextParam.startsWith('/')) {
      destination = getPrimaryDestinationForUser({
        roles,
        onboardingCompleted: Boolean(profile?.onboarding_completed_at),
      });
    }
  } catch {
    // Fallback to onboarding if remote DB tables aren't pushed yet
  }

  return NextResponse.redirect(new URL(destination, request.url));
}
