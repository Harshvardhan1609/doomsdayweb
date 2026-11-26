import Link from 'next/link';
import type { AppLocale } from '@/i18n/request';
import { Logo } from '@/components/ui';

export interface FooterCopy {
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
}

export function Footer({ locale, copy }: { locale: AppLocale; copy: FooterCopy }) {
  const legalLinks = [
    { href: '/about', label: copy.links.about },
    { href: '/faq', label: copy.links.faq },
    { href: '/accessibility', label: copy.links.accessibility },
    { href: '/rules', label: copy.links.rules },
    { href: '/privacy', label: copy.links.privacy },
    { href: '/terms', label: copy.links.terms },
    { href: '/refunds', label: copy.links.refunds },
    { href: '/contact', label: copy.links.contact },
  ];

  return (
    <footer className="border-t border-gold-500/25 bg-obsidian-950 pb-24 text-gold-400 md:pb-12">
      <div className="protocol-container space-y-8 py-12">
        <div className="grid gap-8 md:grid-cols-12 md:items-center">
          <div className="flex flex-wrap items-center gap-6 md:col-span-7">
            <div className="space-y-2">
              <p className="type-micro text-gold-300">{copy.organiser}</p>
              <Logo variant="school" widthPx={148} withClearSpace={false} locale={locale} />
            </div>

            <div className="space-y-2">
              <p className="type-micro text-gold-400">{copy.parent}</p>
              {/* --sin-tech-gradient frame strictly restricted to footer parent credit */}
              <div
                className="inline-flex rounded-[4px] p-[1.5px]"
                style={{ background: 'var(--sin-tech-gradient)' }}
              >
                <div className="rounded-[2px] bg-obsidian-950 p-1">
                  <Logo variant="parent" widthPx={148} withClearSpace={false} locale={locale} />
                </div>
              </div>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4 md:col-span-5"
          >
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[44px] items-center text-[14px] text-gold-400 hover:text-gold-300 hover:underline underline-offset-4"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="border-t border-obsidian-600 pt-6">
          <p className="type-small text-gold-400">{copy.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}
