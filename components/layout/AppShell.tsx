import type { ReactNode } from 'react';
import { getLocale, getMessages } from 'next-intl/server';
import type { AppLocale } from '@/i18n/request';
import { getServerNowMs } from '@/lib/config/time';
import { ButtonLink, SkipLink } from '@/components/ui';
import { Header } from './Header';
import { Footer } from './Footer';

export async function AppShell({ children }: { children: ReactNode }) {
  const rawLocale = await getLocale();
  const locale: AppLocale = rawLocale === 'hi' ? 'hi' : 'en';
  const messages = (await getMessages()) as {
    common: { skipToContent: string; organiserLabel: string };
    nav: {
      home: string;
      events: string;
      schedule: string;
      passes: string;
      institutions: string;
      signIn: string;
      registerInterest: string;
      openMenu: string;
      closeMenu: string;
    };
    controls: {
      languageLabel: string;
      switchToEnglish: string;
      switchToHindi: string;
      audioMuted: string;
      audioUnmuted: string;
      audioToggleLabel: string;
      qualityLabel: string;
      qualityAuto: string;
      qualityLite: string;
      qualityMedium: string;
      qualityCinematic: string;
      countdownLabel: string;
      countdownDays: string;
      countdownHours: string;
      countdownMinutes: string;
      countdownSeconds: string;
      countdownLive: string;
    };
    footer: {
      organiser: string;
      parent: string;
      disclaimer: string;
      links: {
        about: string;
        faq: string;
        accessibility: string;
        rules: string;
        privacy: string;
        terms: string;
        refunds: string;
        contact: string;
      };
    };
  };

  const initialNowMs = getServerNowMs();

  return (
    <div className="flex min-h-dvh flex-col bg-bg text-text-primary">
      <SkipLink label={messages.common.skipToContent} />

      <Header
        locale={locale}
        initialNowMs={initialNowMs}
        copy={{
          homeLabel: messages.nav.home,
          organiserLabel: messages.common.organiserLabel,
          nav: messages.nav,
          controls: messages.controls,
        }}
      />

      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>

      <Footer locale={locale} copy={messages.footer} />

      {/* Mobile sticky CTA bar positioned cleanly at bottom without obstructing form fields */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gold-500/25 bg-obsidian-950/95 px-4 py-2.5 backdrop-blur-md md:hidden">
        <div className="flex items-center justify-between gap-3">
          <span className="type-micro truncate text-gold-400">{messages.common.organiserLabel}</span>
          <ButtonLink href="/register" variant="primary" className="shrink-0 px-4">
            {messages.nav.registerInterest}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
