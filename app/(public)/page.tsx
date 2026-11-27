import { getLocale, getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  MapPin,
  ShieldCheck,
  Store,
  Ticket,
  Users,
} from 'lucide-react';
import { ZONE_LIST, getZoneDisplayName } from '@/lib/config/zones';
import {
  getActiveFeatureFlags,
  getPassOffersData,
  getPublishedSponsorsData,
  getStoryPanelsData,
} from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, Logo, StatusPill, ZoneBadge } from '@/components/ui';
import { ScrollStoryboardController } from '@/components/world/ScrollStoryboardController';
import { ChapterHudRail } from '@/components/world/ChapterHudRail';
import { HeroParallaxCard } from '@/components/public/HeroParallaxCard';
import {
  DualVelocityMarquee,
  VideoMaskedProtocolBanner,
  ZenRollText,
} from '@/components/public/ZenHeroPrimitives';
import { PassCardArtwork } from '@/components/public/PassCardArtwork';
import {
  CityMapTapestrySection,
  PassComparisonTable,
  StoryPanelsInitializer,
  WorldsPortalRing,
} from '@/components/public/HomeStoryboardInteractive';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [localeRaw, t, flags, passes, sponsors, storyPanels] = await Promise.all([
    getLocale(),
    getTranslations(),
    getActiveFeatureFlags(),
    getPassOffersData(),
    getPublishedSponsorsData(),
    getStoryPanelsData(),
  ]);

  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  return (
    <div id="storyboard-root" className="relative overflow-x-clip">
      <ScrollStoryboardController />
      <ChapterHudRail />
      <StoryPanelsInitializer panels={storyPanels} />

      {/* Chapter 00 anchor */}
      <div id="loader" className="sr-only">
        {isHi ? 'चैप्टर 00: प्रोटोकॉल आरंभ' : 'Chapter 00: Hall Igniting'}
      </div>

      {/* Chapter 01 — The Empty Throne (0-15%) */}
      <section
        id="throne"
        aria-labelledby="throne-heading"
        className="protocol-container relative pt-10 pb-16 md:pt-16 md:pb-24"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <StatusPill tone="proposed">{t('common.proposedBadge')}</StatusPill>
              <span className="type-micro text-gold-400">{t('hero.eyebrow')}</span>
            </div>

            <div className="py-1">
              <Logo variant="lockup" widthPx={340} withClearSpace={false} priority locale={locale} />
            </div>

            <h1 id="throne-heading" className="type-display animate-protocol-title">
              {t('hero.subtitle')}
            </h1>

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
                <ZenRollText text={t('hero.ctaRegisterInterest')} />
                <ArrowRight className="h-4 w-4 text-obsidian-950" strokeWidth={1.5} aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href="/events" variant="secondary" size="lg">
                <ZenRollText text={t('hero.ctaExploreEvents')} />
              </ButtonLink>
              <ButtonLink href="/passes" variant="ghost" size="lg">
                {t('hero.ctaPasses')}
              </ButtonLink>
            </div>

            {/* Direct chapter jump links (keyboard & hash navigable) */}
            <nav
              aria-label={isHi ? 'कथा अध्याय सूचकांक' : 'Story chapters'}
              className="flex flex-wrap gap-2 pt-1 text-xs"
            >
              {[
                { href: '#throne', label: isHi ? '01 सिंहासन' : '01 Throne' },
                { href: '#fracture', label: isHi ? '02 दरार' : '02 Fracture' },
                { href: '#worlds', label: isHi ? '03 जिले' : '03 Districts' },
                { href: '#zones', label: isHi ? '04 प्रणालियाँ' : '04 Systems' },
                { href: '#passes', label: isHi ? '05 पास' : '05 Passes' },
                { href: '#community', label: isHi ? '06 समुदाय' : '06 Community' },
                { href: '#finale', label: isHi ? '07 समापन' : '07 Finale' },
              ].map((ch) => (
                <a
                  key={ch.href}
                  href={ch.href}
                  className="rounded-[2px] border border-obsidian-600 bg-obsidian-900/80 px-2.5 py-1 font-mono text-[11px] text-gold-400 hover:border-gold-500/60 hover:text-white"
                >
                  {ch.label}
                </a>
              ))}
            </nav>
          </div>

          {/* 2D Poster + Interactive 3D Parallax & Veo Video Portal Slot */}
          <div className="lg:col-span-5 space-y-3" data-parallax-speed="-0.35">
            <VideoMaskedProtocolBanner />
            <GlassPanel ornate className="p-3 sm:p-4">
              <figure className="space-y-3">
                <HeroParallaxCard
                  posterSrc="/worlds/throne-poster.webp"
                  videoSrc="/worlds/throne-incursion-loop.mp4"
                  posterAlt={t('hero.posterAlt')}
                />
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

      <DualVelocityMarquee />

      {/* Chapter 02 — Null Engine Fracture (15-28%) */}
      <section
        id="fracture"
        aria-labelledby="fracture-heading"
        className="protocol-container border-t border-obsidian-600 py-16 md:py-24"
      >
        <div data-parallax-speed="0.35">
          <GlassPanel className="space-y-5 border-sin-red-500/35 bg-obsidian-900/85 p-6 md:p-8">
          <StatusPill tone="danger">
            {isHi ? 'अध्याय 02 · नल इंजन विघटन' : 'CHAPTER 02 · THE FRACTURE'}
          </StatusPill>
          <h2 id="fracture-heading" className="type-h2 text-gold-300">
            {isHi
              ? 'नल इंजन हर अन्य भविष्य मिटाकर एक ही जोधपुर थोपना चाहता है।'
              : 'THE NULL ENGINE OFFERS ONE PERFECT JODHPUR BY ERASING EVERY OTHER FUTURE.'}
          </h2>
          <p className="type-body max-w-3xl text-white">
            {isHi
              ? 'नीले शहर की छतें, मेहरानगढ़ की प्राचीरें, बावड़ियों की ज्यामिति और घंटाघर समय के साथ अलग हो रहे हैं। ब्लैकआउट से पहले दो दिनों में छह प्रणालियों को पुनः स्थापित करना होगा।'
              : 'Blue-city rooftops, Mehrangarh sandstone ramparts, stepwell geometry, and clocktower fragments drift apart across the horizon. Six systems must be restored in two days before deletion completes.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <ButtonLink href="/passes" variant="secondary">
              {isHi ? 'पास देखें' : 'View Passes'}
            </ButtonLink>
            <ButtonLink href="/events" variant="ghost">
              {isHi ? 'सभी श्रेणियाँ देखें' : 'Browse all categories'}
            </ButtonLink>
          </div>
          </GlassPanel>
        </div>
      </section>

      {/* Chapter 03 — Six Floating Districts & Fictional Story Map (28-48%) */}
      <section
        id="worlds"
        aria-labelledby="worlds-heading"
        className="protocol-container border-t border-obsidian-600 py-16 md:py-24"
      >
        <div className="mb-8 max-w-3xl space-y-2" data-parallax-speed="0.25">
          <span className="type-micro text-emerald-400">
            {isHi ? 'अध्याय 03 · छह जिले' : 'CHAPTER 03 · WORLD MAP DISTRICTS'}
          </span>
          <h2 id="worlds-heading" className="type-h2">
            {isHi ? 'छह तैरते जिले (काल्पनिक मानचित्र)' : 'SIX FLOATING DISTRICTS'}
          </h2>
          <p className="type-body text-gold-400">
            {isHi
              ? 'किसी पोर्टल पर ध्यान केंद्रित करने या प्रवेश करने के लिए कीबोर्ड (Tab + Enter) या सूची दृश्य का उपयोग करें।'
              : 'Tab through portals or switch to List view below. Keyboard Enter travels directly into each district hub.'}
          </p>
        </div>

        <WorldsPortalRing locale={locale} franchiseNamesEnabled={flags.franchise_names_enabled} />
      </section>

      {/* Chapter 04 — Zone Rooms & City-Map Tapestry (48-68%) */}
      <section
        id="zones"
        aria-labelledby="zones-heading"
        className="protocol-container space-y-10 border-t border-obsidian-600 py-16 md:py-24"
      >
        <div className="max-w-2xl space-y-3" data-parallax-speed="0.25">
          <span className="type-micro text-emerald-400">
            {isHi ? 'अध्याय 04 · छह प्रणालियाँ और मानचित्र' : 'CHAPTER 04 · ZONE SANCTUARIES & TAPESTRY'}
          </span>
          <h2 id="zones-heading" className="type-h2">
            {t('zones.sectionTitle')}
          </h2>
          <p className="type-body text-gold-400">{t('zones.sectionLead')}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" data-parallax-speed="-0.18">
          {ZONE_LIST.map((zone) => {
            const zoneName = getZoneDisplayName(zone, flags.franchise_names_enabled, locale);
            const discipline = locale === 'hi' ? zone.disciplineHi : zone.discipline;
            const storyRole = locale === 'hi' ? zone.storyRoleHi : zone.storyRole;
            const mapPanel = locale === 'hi' ? zone.cityMapPanelHi : zone.cityMapPanel;

            return (
              <article
                key={zone.id}
                className="flex flex-col justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-800/90 p-6 transition-colors duration-[var(--motion-ui)] ease-[var(--ease-ui)] hover:border-gold-500/60"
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

        <CityMapTapestrySection
          locale={locale}
          initialPanels={storyPanels}
          franchiseNamesEnabled={flags.franchise_names_enabled}
        />
      </section>

      {/* Chapter 05 — 2:3 Saga Passes + DOM Comparison Table (68-80%) */}
      <section
        id="passes"
        aria-labelledby="passes-heading"
        className="protocol-container space-y-8 border-t border-obsidian-600 py-16 md:py-24"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <StatusPill tone="proposed">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              {isHi ? 'अध्याय 05 · सागा पास' : 'CHAPTER 05 · SAGA PASSES'}
            </StatusPill>
            <h2 id="passes-heading" className="type-h2">
              {isHi ? 'पास श्रेणियाँ व तुलना' : 'COLLECTIBLE SAGA PASSES'}
            </h2>
          </div>
          <ButtonLink href="/passes" variant="secondary">
            {isHi ? 'पूर्ण पास नियम देखें' : 'Full Passes & Entitlements'}
          </ButtonLink>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" data-parallax-speed="-0.22">
          {passes.map((p) => (
            <div
              key={p.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-[6px] border border-gold-500/45 bg-obsidian-900/95 p-4 transition-transform duration-300 hover:-translate-y-1 hover:border-gold-300"
            >
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[4px] border border-gold-500/30 bg-obsidian-950">
                <PassCardArtwork passId={p.id} />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian-950 via-obsidian-950/90 to-transparent p-3">
                  <div className="font-display text-sm font-bold tracking-wider text-gold-300 uppercase">
                    {isHi ? p.publicNameHi : p.publicName}
                  </div>
                  <div className="mt-1 font-mono text-lg font-semibold text-white">
                    ₹{Math.round(p.publicPricePaise / 100)}
                  </div>
                </div>
              </div>
              <p className="mt-3 text-xs text-gold-400">{isHi ? p.summaryHi : p.summary}</p>
            </div>
          ))}
        </div>

        <PassComparisonTable locale={locale} passes={passes} />
      </section>

      {/* Chapter 06 — Community, Institutions, Doom Army, Marketplace & Published Sponsors (80-94%) */}
      <section
        id="community"
        aria-labelledby="community-heading"
        className="protocol-container space-y-8 border-t border-obsidian-600 py-16 md:py-24"
      >
        <div className="space-y-2">
          <span className="type-micro text-emerald-400">
            {isHi ? 'अध्याय 06 · समुदाय व साझेदार' : 'CHAPTER 06 · INSTITUTIONS, VOLUNTEERS & MARKETPLACE'}
          </span>
          <h2 id="community-heading" className="type-h2">
            {isHi ? 'संस्थान, डूम आर्मी, बाज़ार और प्रायोजक' : 'BUILD WITH THE PROTOCOL'}
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4" data-parallax-speed="0.2">
          <GlassPanel className="flex flex-col justify-between space-y-4">
            <div>
              <Building2 className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-semibold text-white uppercase">
                {isHi ? 'संस्थान प्रतिनिधिमंडल' : 'Schools & Colleges'}
              </h3>
              <p className="mt-1.5 text-xs text-gold-400">
                {isHi
                  ? 'न्यूनतम 5 विशिष्ट छात्र, 1:15 संकाय एस्कॉर्ट, और ओवरऑल प्रोटोकॉल ट्रॉफी।'
                  : 'Discounted delegations (min 5 unique students), 1:15 escort policy, and Protocol Trophy scoring.'}
              </p>
            </div>
            <ButtonLink href="/institutions" variant="secondary">
              {isHi ? 'संस्थान मार्गदर्शिका' : 'Institution Guide'}
            </ButtonLink>
          </GlassPanel>

          <GlassPanel className="flex flex-col justify-between space-y-4">
            <div>
              <Users className="h-5 w-5 text-gold-300" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-semibold text-white uppercase">
                {isHi ? 'डूम आर्मी स्वयंसेवक' : 'Doom Army Crew'}
              </h3>
              <p className="mt-1.5 text-xs text-gold-400">
                {isHi
                  ? '12 परिचालन भूमिकाओं में 40 पद/शिफ्ट। आवेदन तिथि: 28 नवम्बर 2026।'
                  : '12 structured student volunteer roles (40 posts/shift) via ceo@sintechnologies.in before 28 Nov.'}
              </p>
            </div>
            <ButtonLink href="/doom-army" variant="secondary">
              {isHi ? 'स्वयंसेवक भूमिकाएँ' : 'Explore Roles'}
            </ButtonLink>
          </GlassPanel>

          <GlassPanel className="flex flex-col justify-between space-y-4">
            <div>
              <Store className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-semibold text-white uppercase">
                {isHi ? 'मार्केटप्लेस व स्टॉल' : 'Marketplace Stalls'}
              </h3>
              <p className="mt-1.5 text-xs text-gold-400">
                {isHi
                  ? 'खाद्य, खुदरा और छात्र क्रिएटर बे (₹2,000–₹8,000, +₹1,000 वापसी योग्य जमा)।'
                  : 'Food, retail, and student creator bays (24–25 Dec) with vetted campus safety review.'}
              </p>
            </div>
            <ButtonLink href="/marketplace" variant="secondary">
              {isHi ? 'स्टॉल विवरण' : 'View Bays'}
            </ButtonLink>
          </GlassPanel>

          <GlassPanel className="flex flex-col justify-between space-y-4">
            <div>
              <Award className="h-5 w-5 text-gold-500" aria-hidden="true" />
              <h3 className="mt-3 font-display text-base font-semibold text-white uppercase">
                {isHi ? 'साझेदारी व प्रायोजन' : 'Patronage & Sponsors'}
              </h3>
              <p className="mt-1.5 text-xs text-gold-400">
                {isHi
                  ? 'केवल अनुमोदित एवं हस्ताक्षरित प्रायोजक। निर्णय-प्रक्रिया से पूर्णतः स्वतंत्र।'
                  : 'Patronage tiers (₹25k–₹1.5L) with editorial & judging separation.'}
              </p>
            </div>
            <ButtonLink href="/sponsors" variant="secondary">
              {isHi ? 'प्रायोजक पैकेज' : 'Sponsor Deck'}
            </ButtonLink>
          </GlassPanel>
        </div>

        {/* Live Published Sponsor Wall — hidden when 0 published sponsors */}
        {sponsors.length > 0 && (
          <GlassPanel className="space-y-4">
            <h3 className="font-display text-base font-semibold text-gold-500 uppercase">
              {isHi ? 'अनुमोदित साझेदार' : 'Confirmed Partners'}
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
              {sponsors.map((s) => (
                <div
                  key={s.id}
                  className="rounded-[4px] border border-gold-500/25 bg-obsidian-950/70 p-3 text-xs"
                >
                  <div className="font-semibold text-white">{s.displayName}</div>
                  <div className="mt-1 text-gold-400 capitalize">{s.tier.replace('_', ' ')}</div>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}
      </section>

      {/* Chapter 07 — Finale Convergence & Status Transparency (94-100%) */}
      <section
        id="finale"
        aria-labelledby="finale-heading"
        className="protocol-container border-t border-obsidian-600 pt-16 pb-20 md:pt-20 md:pb-24"
      >
        <GlassPanel ornate className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Logo variant="monogram" widthPx={36} withClearSpace={false} locale={locale} />
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                <h2 id="finale-heading" className="type-h3 text-gold-300">
                  {t('status.title')}
                </h2>
              </div>
            </div>
            <p className="type-small max-w-3xl text-gold-400">{t('status.notice')}</p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <ButtonLink href="/register" variant="primary">
              {t('hero.ctaRegisterInterest')}
            </ButtonLink>
            <ButtonLink href="/passes" variant="secondary">
              {t('hero.ctaPasses')}
            </ButtonLink>
          </div>
        </GlassPanel>
      </section>
    </div>
  );
}
