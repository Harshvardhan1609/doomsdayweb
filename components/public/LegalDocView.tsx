import Link from 'next/link';
import { Logo } from '@/components/ui';

export interface LegalSection {
  heading: string;
  body: string;
}

export function LegalDocView({
  locale,
  title,
  version,
  status,
  sections,
  backHref = '/rules',
  backLabel,
  extraLinks,
}: {
  locale: 'en' | 'hi';
  title: string;
  version: number;
  status: string;
  sections: LegalSection[];
  backHref?: string;
  backLabel?: string;
  extraLinks?: Array<{ href: string; label: string }>;
}) {
  const isHi = locale === 'hi';

  return (
    <section className="surface-light min-h-[70vh] bg-parchment-50 py-12 text-ink-900">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink-900/15 pb-6">
          <Logo variant="lockup" lightSurface widthPx={210} locale={locale} />
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-[2px] border border-emerald-900/30 bg-sage-100 px-2.5 py-1 text-emerald-900">
              v{version}.0 · {status.toUpperCase()}
            </span>
            <Link
              href={backHref}
              className="rounded-[4px] border border-ink-900/20 px-3 py-1 text-ink-900 hover:bg-sage-100"
            >
              {backLabel ?? (isHi ? 'नियम सूचकांक' : 'All Rules & Policies')}
            </Link>
          </div>
        </div>

        <div
          role="note"
          className="mb-6 rounded-[4px] border border-bronze-600/40 bg-sage-100 px-4 py-3 text-sm text-ink-900"
        >
          <strong className="font-semibold text-emerald-900">
            {isHi ? 'प्रस्तावित मसौदा — ' : 'Proposed — pending legal and finance approval: '}
          </strong>
          {isHi
            ? 'कानूनी एवं वित्तीय स्वीकृति के बाद अंतिम संस्करण प्रकाशित किया जाएगा। 24–25 दिसंबर 2026, जोधपुर।'
            : 'Proposed — pending legal and finance approval. Official edition documents will lock prior to paid ticket release for 24–25 December 2026, Jodhpur (venue to be announced).'}
        </div>

        <h1 className="font-display text-2xl font-bold tracking-wide text-emerald-900 uppercase sm:text-3xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-ink-900/75">
          {isHi
            ? 'आयोजक: SIN School of AI (SIN Technologies का अंग) · पूर्णतः स्वतंत्र महोत्सव'
            : 'Organised by SIN School of AI (a wing of SIN Technologies) · Independent festival'}
        </p>

        <div className="mt-8 space-y-6">
          {sections.map((section) => (
            <article
              key={section.heading}
              className="rounded-[4px] border border-ink-900/12 bg-white/75 p-5 shadow-xs"
            >
              <h2 className="text-lg font-semibold text-emerald-900">{section.heading}</h2>
              <p className="mt-2 leading-relaxed text-ink-900/90">{section.body}</p>
            </article>
          ))}
        </div>

        {extraLinks && extraLinks.length > 0 && (
          <nav
            aria-label={isHi ? 'संबंधित दस्तावेज़' : 'Related legal documents'}
            className="mt-8 flex flex-wrap gap-3 border-t border-ink-900/15 pt-6 text-sm"
          >
            {extraLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[4px] border border-emerald-900/30 bg-sage-100 px-3 py-1.5 font-medium text-emerald-900 hover:bg-emerald-900 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
