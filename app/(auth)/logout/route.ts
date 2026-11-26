import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/server/supabase/server';
import { TEST_HARNESS_COOKIE } from '@/lib/server/test-harness';

async function performLogout(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  } catch {
    // Ignore when running without live Supabase session
  }

  const response = NextResponse.redirect(new URL('/', request.url), { status: 303 });
  response.cookies.delete(TEST_HARNESS_COOKIE);
  return response;
}

export async function POST(request: Request) {
  return performLogout(request);
}

export async function GET(request: Request) {
  return performLogout(request);
}
