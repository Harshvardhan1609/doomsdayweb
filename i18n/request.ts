import { cookies } from 'next/headers';
import { getRequestConfig } from 'next-intl/server';

export const SUPPORTED_LOCALES = ['en', 'hi'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

export function normalizeLocale(value: string | undefined): AppLocale {
  return value === 'hi' ? 'hi' : 'en';
}

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const locale = normalizeLocale(rawLocale);

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
