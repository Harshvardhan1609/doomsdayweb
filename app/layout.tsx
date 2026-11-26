import type { Metadata } from 'next';
import {
  Cinzel,
  Inter,
  JetBrains_Mono,
  Noto_Sans_Devanagari,
  Tiro_Devanagari_Hindi,
} from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { getEventDayStore } from '@/lib/server/event-day-store';
import './globals.css';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '600'],
  variable: '--font-cinzel',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-noto-devanagari',
  display: 'swap',
});

const tiroHindi = Tiro_Devanagari_Hindi({
  subsets: ['devanagari'],
  weight: ['400'],
  variable: '--font-tiro-hindi',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  return {
    metadataBase: new URL(siteUrl),
    title: t('title'),
    description: t('description'),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const ed = getEventDayStore();

  const fontVars =
    locale === 'hi'
      ? [
          cinzel.variable,
          inter.variable,
          jetbrainsMono.variable,
          notoDevanagari.variable,
          tiroHindi.variable,
        ].join(' ')
      : [cinzel.variable, inter.variable, jetbrainsMono.variable].join(' ');

  return (
    <html lang={locale} className={fontVars}>
      <body>
        {ed.emergencyNoticeActive && ed.emergencyNoticeText && (
          <div
            role="alert"
            data-testid="global-emergency-banner"
            className="border-b-2 border-sin-red-500 bg-obsidian-950 px-4 py-3 text-center text-sm font-semibold text-white"
          >
            <span className="mr-2 inline-block rounded-[2px] bg-sin-red-700 px-2 py-0.5 font-mono text-xs text-white uppercase">
              [OFFICIAL NOTICE]
            </span>
            {ed.emergencyNoticeText}
          </div>
        )}
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AppShell>{children}</AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
