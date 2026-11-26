'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';
import type { AppLocale } from '@/i18n/request';
import { ButtonLink, CountdownMono, Logo } from '@/components/ui';
import { LanguageToggle } from './LanguageToggle';
import { HudControls } from './HudControls';

export interface HeaderCopy {
  homeLabel: string;
  organiserLabel: string;
  nav: {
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
}

export function Header({
  locale,
  copy,
  initialNowMs,
}: {
  locale: AppLocale;
  copy: HeaderCopy;
  initialNowMs: number;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = [
    { href: '/events', label: copy.nav.events },
    { href: '/schedule', label: copy.nav.schedule },
    { href: '/passes', label: copy.nav.passes },
    { href: '/institutions', label: copy.nav.institutions },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-gold-500/20 bg-obsidian-950/92 backdrop-blur-md">
      <div className="protocol-container flex min-h-[72px] items-center justify-between gap-3 py-2">
        {/* Top-left monogram + organiser badge */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2.5 rounded-[2px] pr-2"
          >
            <Logo variant="monogram" widthPx={36} withClearSpace={false} priority locale={locale} />
            <span className="hidden font-mono text-[11px] font-medium tracking-[0.14em] text-gold-300 uppercase sm:inline">
              SINVERSE
            </span>
            <span className="sr-only">{copy.homeLabel}</span>
          </Link>
          <span className="hidden border-l border-obsidian-600 pl-3 xl:inline-flex">
            <Logo variant="school" widthPx={96} withClearSpace={false} locale={locale} />
          </span>
        </div>

        {/* Centre angular navigation bar (desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 border-x border-gold-500/30 bg-obsidian-800/80 px-3 py-1 lg:flex"
          style={{
            clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
          }}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="inline-flex min-h-[44px] items-center px-3.5 text-[14px] font-medium text-gold-300 transition-colors hover:text-emerald-400"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2">
          <div className="hidden xl:block">
            <CountdownMono
              initialNowMs={initialNowMs}
              labels={{
                days: copy.controls.countdownDays,
                hours: copy.controls.countdownHours,
                minutes: copy.controls.countdownMinutes,
                seconds: copy.controls.countdownSeconds,
                live: copy.controls.countdownLive,
                ariaLabel: copy.controls.countdownLabel,
              }}
            />
          </div>

          <LanguageToggle
            locale={locale}
            labels={{
              groupLabel: copy.controls.languageLabel,
              en: copy.controls.switchToEnglish,
              hi: copy.controls.switchToHindi,
            }}
          />

          <div className="hidden md:block">
            <HudControls labels={copy.controls} />
          </div>

          <Link
            href="/login"
            className="hidden min-h-[44px] items-center px-2.5 text-[14px] font-medium text-gold-400 hover:text-white sm:inline-flex"
          >
            {copy.nav.signIn}
          </Link>

          <ButtonLink href="/register" variant="primary" className="hidden md:inline-flex">
            {copy.nav.registerInterest}
          </ButtonLink>

          <button
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-protocol-nav"
            aria-label={menuOpen ? copy.nav.closeMenu : copy.nav.openMenu}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-[2px] border border-obsidian-600 bg-obsidian-800 text-gold-300 lg:hidden"
          >
            {menuOpen ? (
              <X className="h-5 w-5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile collapsible navigation & HUD strip */}
      {menuOpen && (
        <div
          id="mobile-protocol-nav"
          className="border-t border-obsidian-600 bg-obsidian-900 px-4 py-4 lg:hidden"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <CountdownMono
              initialNowMs={initialNowMs}
              labels={{
                days: copy.controls.countdownDays,
                hours: copy.controls.countdownHours,
                minutes: copy.controls.countdownMinutes,
                seconds: copy.controls.countdownSeconds,
                live: copy.controls.countdownLive,
                ariaLabel: copy.controls.countdownLabel,
              }}
            />
            <HudControls labels={copy.controls} />
          </div>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[44px] items-center rounded-[2px] border border-transparent px-3 text-[15px] font-medium text-gold-300 hover:border-obsidian-600 hover:bg-obsidian-800"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[44px] items-center rounded-[2px] px-3 text-[15px] font-medium text-gold-400 hover:bg-obsidian-800"
            >
              {copy.nav.signIn}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
