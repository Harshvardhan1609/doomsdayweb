import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { LegalDocView, type LegalSection } from '@/components/public/LegalDocView';
import { getEventBySlug, getLegalDocData } from '@/lib/server/data/public';
import { ZONES, getZoneDisplayName } from '@/lib/config/zones';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEventBySlug(slug);
  if (ev) {
    return {
      title: `${ev.title} Rules | SINVERSE DOOMSDAY`,
      description: `Proposed rulebook, eligibility, equipment, and 100-point rubric for ${ev.title}.`,
      alternates: { canonical: `/rules/${ev.id}` },
    };
  }
  return {
    title: `Rulebook (${slug}) | SINVERSE DOOMSDAY`,
    alternates: { canonical: `/rules/${slug}` },
  };
}

export default async function RuleSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  if (slug === 'privacy' || slug === 'terms' || slug === 'refunds' || slug === 'rules') {
    const doc = await getLegalDocData(slug);
    return (
      <LegalDocView
        locale={locale}
        title={isHi ? doc.titleHi : doc.titleEn}
        version={doc.version}
        status={doc.status}
        sections={isHi ? doc.sectionsHi : doc.sectionsEn}
      />
    );
  }

  const ev = await getEventBySlug(slug);
  if (!ev) notFound();

  const sections: LegalSection[] = [
    {
      heading: isHi ? '1. प्रणाली व प्रारूप' : '1. System, Team Size & Eligibility',
      body: isHi
        ? `${getZoneDisplayName(ZONES[ev.zoneId], false, 'hi')} · टीम आकार: ${ev.teamMinSize}–${ev.teamMaxSize}${ev.requires18Plus ? ' · केवल 18+' : ''} · अधिकतम क्षमता: ${ev.capTotal ?? 'असीमित'}`
        : `System: ${getZoneDisplayName(ZONES[ev.zoneId], false, 'en')} · Team/Unit size: ${ev.teamMinSize}–${ev.teamMaxSize} (${ev.bookingUnit})${ev.requires18Plus ? ' · Strictly 18+ only' : ''}${ev.requiresBothDays ? ' · Requires attendance on both 24 & 25 Dec 2026' : ''}${ev.capTotal ? ` · Confirmed cap: ${ev.capTotal}` : ''}.`,
    },
    {
      heading: isHi ? '2. आधिकारिक नियम' : '2. Competition & Participation Rules',
      body: isHi ? ev.rulesHi : ev.rulesEn,
    },
    {
      heading: isHi ? '3. उपकरण व अनुमत साधन' : '3. Equipment, Allowed Tools & Conduct',
      body: `${ev.allowedTools} ${ev.equipmentNotes}`.trim(),
    },
  ];

  if (ev.rubric.length > 0) {
    sections.push({
      heading: isHi ? '4. मूल्यांकन मानदंड (100 अंक)' : '4. Scoring Rubric (100 Points)',
      body: ev.rubric
        .map((r) => `${isHi ? r.labelHi : r.label}: ${r.weight} pts`)
        .join(' · '),
    });
  }

  sections.push({
    heading: isHi ? '5. पुरस्कार व अनुमति स्थिति' : '5. Prize & Permission Status',
    body: ev.prizeConfirmed && ev.prizePoolPaise
      ? `Confirmed prize pool: ₹${Math.round(ev.prizePoolPaise / 100).toLocaleString('en-IN')}.`
      : isHi
        ? 'पुरस्कार: घोषणा शीघ्र की जाएगी (To be announced)।'
        : `Prizes: To be announced. Permission status: ${ev.permissionStatus.toUpperCase()}.`,
  });

  return (
    <LegalDocView
      locale={locale}
      title={`${isHi ? ev.titleHi : ev.title} — ${isHi ? 'नियमावली' : 'Rulebook'}`}
      version={1}
      status={ev.status}
      sections={sections}
      extraLinks={[
        { href: `/events/${ev.id}`, label: isHi ? 'इवेंट विवरण देखें' : `Back to ${ev.title} Event Page` },
        { href: '/rules', label: isHi ? 'सभी नियम' : 'All Rules' },
      ]}
    />
  );
}
