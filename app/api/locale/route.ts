import { NextResponse } from 'next/server';
import { LOCALE_COOKIE_NAME, normalizeLocale } from '@/i18n/request';

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type') ?? '';
  let nextLocale = 'en';

  if (contentType.includes('application/json')) {
    const body = (await request.json().catch(() => ({}))) as { locale?: string };
    nextLocale = normalizeLocale(body.locale);
  } else {
    const formData = await request.formData().catch(() => null);
    nextLocale = normalizeLocale(formData?.get('locale')?.toString());
  }

  let safePath = '/';
  const referer = request.headers.get('referer');
  if (referer) {
    try {
      const refUrl = new URL(referer);
      safePath = `${refUrl.pathname}${refUrl.search}` || '/';
    } catch {
      safePath = '/';
    }
  }

  const response = contentType.includes('application/json')
    ? NextResponse.json({ locale: nextLocale })
    : new NextResponse(null, {
        status: 303,
        headers: { Location: safePath },
      });

  response.cookies.set(LOCALE_COOKIE_NAME, nextLocale, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  });

  return response;
}
