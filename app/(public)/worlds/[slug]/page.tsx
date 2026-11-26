import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { getZoneDisplayName } from '@/lib/config/zones';
import {
  getActiveFeatureFlags,
  getAllEventsData,
  getZoneBySlug,
} from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill, ZoneBadge } from '@/components/ui';
import { WorldArrivalBridge } from '@/components/public/WorldArrivalBridge';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const zone = getZoneBySlug(slug);
  if (!zone) return { title: 'Zone Not Found | SINVERSE DOOMSDAY' };
  return {
    title: `${zone.publicName} — ${zone.discipline} | SINVERSE DOOMSDAY`,
    description: `${zone.storyRole} in Jodhpur. ${zone.discipline}.`,
    alternates: { canonical: `/worlds/${zone.id}` },
  };
}

export default async function WorldDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ portal?: string }>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const zone = getZoneBySlug(slug);
  if (!zone) notFound();

  const [flags, events, localeRaw] = await Promise.all([
    getActiveFeatureFlags(),
    getAllEventsData(),
    getLocale(),
  ]);

  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const zoneEvents = events.filter((e) => e.zoneId === zone.id);
  const displayName = getZoneDisplayName(zone, flags.franchise_names_enabled, locale);
  const isPortalArrival = query.portal === '1';

  return (
    <div className="protocol-container space-y-8 py-12">
      <WorldArrivalBridge zoneName={displayName} isPortalArrival={isPortalArrival} locale={locale} />
      <header
        className="space-y-4 rounded-[4px] border border-obsidian-600 bg-obsidian-800 p-8"
        style={{ borderTopWidth: '4px', borderTopColor: zone.accent }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ZoneBadge zone={zone} franchiseNamesEnabled={flags.franchise_names_enabled} locale={locale} />
          <StatusPill tone="proposed">2D DIRECT ACCESS · NO ANIMATION REQUIRED</StatusPill>
        </div>
        <h1 className="type-h1" style={{ color: zone.accent }}>
          {displayName}
        </h1>
        <p className="type-h3 text-white">{isHi ? zone.disciplineHi : zone.discipline}</p>
        <p className="type-body max-w-2xl text-gold-300">
          <strong>{isHi ? 'मिशन:' : 'Protocol mission:'}</strong>{' '}
          {isHi ? zone.storyRoleHi : zone.storyRole} ·{' '}
          <strong>{isHi ? 'मानचित्र पैनल:' : 'City-map panel:'}</strong>{' '}
          {isHi ? zone.cityMapPanelHi : zone.cityMapPanel}
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="type-h2">{isHi ? 'इस ज़ोन के कार्यक्रम' : 'Events in this Zone'}</h2>
        <div className="grid gap-6 md:grid-cols-2">
          {zoneEvents.map((ev) => (
            <GlassPanel key={ev.id} className="space-y-3">
              <h3 className="type-h3 text-white">{isHi ? ev.titleHi : ev.title}</h3>
              <p className="type-small text-gold-400">{isHi ? ev.summaryHi : ev.summary}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                <ButtonLink href={`/events/${ev.id}`} variant="secondary">
                  {isHi ? 'विवरण देखें' : 'View details'}
                </ButtonLink>
                <ButtonLink href={`/register?category=${ev.id}`} variant="primary">
                  {isHi ? 'रुचि दर्ज करें' : 'Register interest'}
                </ButtonLink>
              </div>
            </GlassPanel>
          ))}
        </div>
      </section>
    </div>
  );
}
