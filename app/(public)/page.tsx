import { getLocale, getTranslations } from 'next-intl/server';
import { ArrowRight, Calendar, MapPin, ShieldCheck } from 'lucide-react';
import { getFeatureFlags } from '@/lib/config/flags';
import { ZONE_LIST, getZoneDisplayName } from '@/lib/config/zones';
import { ButtonLink, GlassPanel, Logo, StatusPill, ZoneBadge } from '@/components/ui';

export default async function HomePage() {
  const localeRaw = await getLocale();
  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const t = await getTranslations();
  const flags = getFeatureFlags();

  return (
    <div className="relative overflow-hidden">
      {/* Subtle architectural emerald ambient backdrop (2D, zero WebGL required) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] opacity-70"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 12%, rgba(31,184,90,0.18), rgba(11,31,23,0.12) 55%, transparent 80%)',
        }}
      />

      {/* Hero Section */}
      <section className="protocol-container relative pt-10 pb-16 md:pt-16 md:pb-24">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill tone="proposed">{t('common.proposedBadge')}</StatusPill>
              <span className="type-micro text-gold-400">{t('hero.eyebrow')}</span>
            </div>

            <div className="py-1">
              <Logo variant="lockup" widthPx={340} withClearSpace={false} priority locale={locale} />
            </div>

            <h1 className="type-display animate-protocol-title">{t('hero.subtitle')}</h1>

            <p className="type-h3 text-gold-300">{t('hero.tagline')}</p>

            <p className="type-body max-w-xl text-gold-400">{t('hero.storyLead')}</p>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-obsidian-600 py-3 text-[14px] text-gold-300">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                <span>{t('hero.metaLine')}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <ButtonLink href="/register" variant="primary" size="lg">
                {t('hero.ctaRegisterInterest')}
                <ArrowRight className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/events" variant="secondary" size="lg">
                {t('hero.ctaExploreEvents')}
              </ButtonLink>
              <ButtonLink href="/passes" variant="ghost" size="lg">
                {t('hero.ctaPasses')}
              </ButtonLink>
            </div>
          </div>

          {/* Poster Image Slot (2D fallback / key visual) */}
          <div className="lg:col-span-5">
            <GlassPanel ornate className="p-4">
              <figure className="space-y-3">
                <div className="overflow-hidden rounded-[2px] border border-gold-500/30 bg-obsidian-950">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/worlds/throne-poster.webp"
                    alt={t('hero.posterAlt')}
                    width={960}
                    height={540}
                    fetchPriority="high"
                    className="block aspect-video w-full object-cover"
                  />
                </div>
                <figcaption className="flex items-center justify-between gap-2">
                  <span className="type-micro text-gold-400">{t('hero.posterCaption')}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 uppercase">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    JODHPUR
                  </span>
                </figcaption>
              </figure>
            </GlassPanel>
          </div>
        </div>
      </section>

      {/* Six Systems / Zone Cards */}
      <section
        aria-labelledby="zones-heading"
        className="protocol-container border-t border-obsidian-600 py-16 md:py-24"
      >
        <div className="mb-10 max-w-2xl space-y-3">
          <h2 id="zones-heading" className="type-h2">
            {t('zones.sectionTitle')}
          </h2>
          <p className="type-body text-gold-400">{t('zones.sectionLead')}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {ZONE_LIST.map((zone) => {
            const zoneName = getZoneDisplayName(zone, flags.franchise_names_enabled, locale);
            const discipline = locale === 'hi' ? zone.disciplineHi : zone.discipline;
            const storyRole = locale === 'hi' ? zone.storyRoleHi : zone.storyRole;
            const mapPanel = locale === 'hi' ? zone.cityMapPanelHi : zone.cityMapPanel;

            return (
              <article
                key={zone.id}
                className="flex flex-col justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-800 p-6 transition-colors duration-[var(--motion-ui)] ease-[var(--ease-ui)] hover:border-gold-500/60"
                style={{ borderTopWidth: '3px', borderTopColor: zone.accent }}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3
                      className="font-display text-[24px] tracking-[0.14em] uppercase"
                      style={{ color: zone.accent }}
                    >
                      {zoneName}
                    </h3>
                    <span
                      aria-hidden="true"
                      className="mt-2 h-2.5 w-2.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: zone.accent }}
                    />
                  </div>

                  <ZoneBadge
                    zone={zone}
                    franchiseNamesEnabled={flags.franchise_names_enabled}
                    locale={locale}
                  />

                  <dl className="space-y-2 border-t border-obsidian-600 pt-4 text-[14px]">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-gold-400">{t('zones.disciplineLabel')}</dt>
                      <dd className="text-right font-medium text-white">{discipline}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-gold-400">{t('zones.storyRoleLabel')}</dt>
                      <dd className="text-right font-medium text-gold-300">{storyRole}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="text-gold-400">{t('zones.mapPanelLabel')}</dt>
                      <dd className="text-right text-white">{mapPanel}</dd>
                    </div>
                  </dl>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Honest Edition Status Banner (no fake counters, sponsors, or prizes) */}
      <section aria-labelledby="edition-status-heading" className="protocol-container pb-16 md:pb-24">
        <GlassPanel className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
              <h2 id="edition-status-heading" className="type-h3 text-gold-300">
                {t('status.title')}
              </h2>
            </div>
            <p className="type-small max-w-3xl text-gold-400">{t('status.notice')}</p>
          </div>
          <ButtonLink href="/register" variant="secondary" className="shrink-0">
            {t('hero.ctaRegisterInterest')}
          </ButtonLink>
        </GlassPanel>
      </section>
    </div>
  );
}
