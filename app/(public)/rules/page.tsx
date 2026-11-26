import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { Logo } from '@/components/ui';
import { getAllEventsData, getLegalDocData } from '@/lib/server/data/public';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Rules & Governance | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Proposed festival rules, competition handbooks, privacy, terms, and refund policies for SINVERSE DOOMSDAY (24–25 Dec 2026, Jodhpur).',
  alternates: { canonical: '/rules' },
};

export default async function RulesIndexPage() {
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const [rulesDoc, events] = await Promise.all([getLegalDocData('rules'), getAllEventsData()]);

  return (
    <section className="surface-light min-h-[75vh] bg-parchment-50 py-12 text-ink-900">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink-900/15 pb-6">
          <Logo variant="lockup" lightSurface widthPx={210} locale={locale} />
          <span className="rounded-[2px] border border-emerald-900/30 bg-sage-100 px-3 py-1 text-xs font-semibold text-emerald-900">
            v{rulesDoc.version}.0 · {isHi ? 'प्रस्तावित' : 'PROPOSED — PENDING APPROVAL'}
          </span>
        </div>

        <div
          role="note"
          className="mb-6 rounded-[4px] border border-bronze-600/40 bg-sage-100 px-4 py-3 text-sm text-ink-900"
        >
          <strong className="font-semibold text-emerald-900">
            {isHi ? 'स्थिति: ' : 'Proposed — pending legal and finance approval: '}
          </strong>
          {isHi
            ? 'ये नियम प्रस्तावित हैं और कानूनी व वित्तीय स्वीकृति के बाद अंतिम रूप दिए जाएंगे।'
            : 'All core policies, competition rubrics, and welfare safeguards below are published for transparent inspection prior to paid sales.'}
        </div>

        <h1 className="font-display text-2xl font-bold tracking-wide text-emerald-900 uppercase sm:text-3xl">
          {isHi ? rulesDoc.titleHi : rulesDoc.titleEn}
        </h1>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {(isHi ? rulesDoc.sectionsHi : rulesDoc.sectionsEn).map((sec) => (
            <div key={sec.heading} className="rounded-[4px] border border-ink-900/12 bg-white/80 p-5">
              <h2 className="text-base font-semibold text-emerald-900">{sec.heading}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-900/85">{sec.body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-semibold text-emerald-900">
          {isHi ? 'कानूनी एवं नीति दस्तावेज़' : 'Policy & Legal Documents'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {[
            { href: '/privacy', label: isHi ? 'गोपनीयता नीति' : 'Privacy Policy', slug: 'privacy' },
            { href: '/terms', label: isHi ? 'सहभागिता शर्तें' : 'Terms & Inclusions', slug: 'terms' },
            { href: '/refunds', label: isHi ? 'रिफंड व स्थानांतरण' : 'Refund & Transfer Policy', slug: 'refunds' },
          ].map((doc) => (
            <Link
              key={doc.href}
              href={doc.href}
              className="rounded-[4px] border border-emerald-900/25 bg-white p-4 font-medium text-emerald-900 hover:bg-sage-100"
            >
              {doc.label} →
            </Link>
          ))}
        </div>

        <h2 className="mt-10 text-xl font-semibold text-emerald-900">
          {isHi ? 'प्रतियोगिता व गतिविधि नियमावली (19 श्रेणियाँ)' : 'Event-Specific Rulebooks (All 19 Categories)'}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <Link
              key={ev.id}
              href={`/rules/${ev.id}`}
              className="flex flex-col justify-between rounded-[4px] border border-ink-900/15 bg-white/85 p-4 hover:border-emerald-900/50 hover:bg-sage-100/60"
            >
              <div>
                <div className="font-semibold text-emerald-900">{isHi ? ev.titleHi : ev.title}</div>
                <p className="mt-1 line-clamp-2 text-xs text-ink-900/75">
                  {isHi ? ev.rulesHi : ev.rulesEn}
                </p>
              </div>
              <div className="mt-3 text-xs font-medium text-emerald-900">
                {isHi ? 'नियम पढ़ें →' : 'Read rulebook →'}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
