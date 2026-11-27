'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronLeft, ChevronRight, Compass, LayoutGrid, List, Sparkles } from 'lucide-react';
import { ZONE_LIST, getZoneDisplayName, type ZoneId } from '@/lib/config/zones';
import { useWorldStore, type StoryPanelDto } from '@/lib/world/store';
import { getWorldAudioManager } from '@/lib/world/audio';
import { Button, ButtonLink, GlassPanel, StatusPill } from '@/components/ui';
import type { PublicPassOffer } from '@/lib/domain/types';

// Note: PublicPassOffer & StoryPanelDto are shared client-safe DTOs.
export function StoryPanelsInitializer({ panels }: { panels: StoryPanelDto[] }) {
  useEffect(() => {
    useWorldStore.getState().setStoryPanels(panels);
  }, [panels]);
  return null;
}

/**
 * Chapter 03 interactive Six-Districts Portal Ring with accessible "List view" toggle,
 * keyboard Tab cycling, Enter portal travel (1.6-2.4s when immersive, immediate on Lite/reduced),
 * and explicit "Fictional story map" label.
 */
export function WorldsPortalRing({
  locale,
  franchiseNamesEnabled,
}: {
  locale: 'en' | 'hi';
  franchiseNamesEnabled: boolean;
}) {
  const router = useRouter();
  const isHi = locale === 'hi';
  const [listMode, setListMode] = useState(false);
  const [travelingTo, setTravelingTo] = useState<ZoneId | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartXRef = useRef<number | null>(null);

  const focusedZoneId = useWorldStore((s) => s.focusedZoneId);
  const resolvedTier = useWorldStore((s) => s.resolvedTier);
  const setFocusedZoneId = useWorldStore((s) => s.setFocusedZoneId);
  const setPortalTravelTarget = useWorldStore((s) => s.setPortalTravelTarget);

  const activeZone = ZONE_LIST[activeIndex] ?? ZONE_LIST[0]!;
  const activeZoneName = getZoneDisplayName(activeZone, franchiseNamesEnabled, locale);

  function selectCarouselIndex(nextIdx: number) {
    const wrapped = (nextIdx + ZONE_LIST.length) % ZONE_LIST.length;
    setActiveIndex(wrapped);
    setFocusedZoneId(ZONE_LIST[wrapped]?.id ?? null);
  }

  function handlePortalEnter(zoneId: ZoneId) {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    void getWorldAudioManager().playSlot('steelClick');

    if (reduced || resolvedTier === 'lite') {
      router.push(`/worlds/${zoneId}`);
      return;
    }

    // 1.6s eased camera travel into selected portal before transitioning to zone overlay
    setTravelingTo(zoneId);
    setPortalTravelTarget(zoneId);
    window.setTimeout(() => {
      setPortalTravelTarget(null);
      router.push(`/worlds/${zoneId}?portal=1`);
    }, 1600);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <StatusPill tone="proposed">
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            {isHi ? 'काल्पनिक कथा मानचित्र · केवल कहानी हेतु' : 'Fictional story map · Not venue map'}
          </StatusPill>
        </div>

        <div className="inline-flex rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-1">
          <button
            type="button"
            onClick={() => setListMode(false)}
            aria-pressed={!listMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] px-3 text-xs font-medium ${
              !listMode ? 'bg-emerald-900 text-emerald-200' : 'text-gold-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? 'पोर्टल दृश्य' : 'Portal arc view'}</span>
          </button>
          <button
            type="button"
            onClick={() => setListMode(true)}
            aria-pressed={listMode}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] px-3 text-xs font-medium ${
              listMode ? 'bg-emerald-900 text-emerald-200' : 'text-gold-400 hover:text-white'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isHi ? 'सूची दृश्य' : 'List view'}</span>
          </button>
        </div>
      </div>

      {travelingTo && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[4px] border border-emerald-400/50 bg-emerald-900/40 px-4 py-2.5 font-mono text-xs text-emerald-200"
        >
          {isHi ? 'प्रणाली पोर्टल की ओर यात्रा जारी...' : `Travelling to ${travelingTo} sanctuary...`}
        </div>
      )}

      {listMode ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {ZONE_LIST.map((zone) => {
            const zoneName = getZoneDisplayName(zone, franchiseNamesEnabled, locale);
            return (
              <Link
                key={zone.id}
                href={`/worlds/${zone.id}`}
                className="flex items-center justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-900/85 p-4 hover:border-gold-500/60"
                style={{ borderLeftWidth: '4px', borderLeftColor: zone.accent }}
              >
                <div>
                  <div className="font-display text-sm font-semibold uppercase" style={{ color: zone.accent }}>
                    {zoneName}
                  </div>
                  <div className="text-xs text-white">
                    {isHi ? zone.disciplineHi : zone.discipline}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-gold-400">24–25 Dec 2026 · Proposed</div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          {/* ZEN Liquid-Glass Interactive Showcase Stage (01 of 06, drag + arrow keys) */}
          <div
            role="region"
            aria-label={isHi ? 'लिक्विड ग्लास प्रणाली हिंडोला' : 'Liquid glass systems carousel'}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                selectCarouselIndex(activeIndex + 1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                selectCarouselIndex(activeIndex - 1);
              } else if (e.key === 'Escape') {
                setFocusedZoneId(null);
              } else if (e.key === 'Enter') {
                handlePortalEnter(activeZone.id);
              }
            }}
            onPointerDown={(e) => {
              dragStartXRef.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (dragStartXRef.current === null) return;
              const dx = e.clientX - dragStartXRef.current;
              dragStartXRef.current = null;
              if (Math.abs(dx) > 40) {
                selectCarouselIndex(dx < 0 ? activeIndex + 1 : activeIndex - 1);
              }
            }}
            className="relative overflow-hidden rounded-[8px] border border-white/20 bg-obsidian-950/65 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl transition-all focus-visible:ring-2 focus-visible:ring-emerald-400"
            style={{
              backgroundImage: `radial-gradient(620px circle at 85% 15%, ${activeZone.accent}24, transparent 58%), radial-gradient(480px circle at 12% 85%, rgba(199,180,132,0.12), transparent 60%)`,
            }}
          >
            {/* Subtle chromatic glass edge highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-sin-red-500/60 via-emerald-400/80 to-gold-300/70"
            />
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3 font-mono text-xs tracking-[0.16em] text-gold-300 uppercase">
                  <span>
                    {String(activeIndex + 1).padStart(2, '0')} of {String(ZONE_LIST.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-300">
                    {isHi ? 'तीर कुंजियों या ड्रैग से ब्राउज़ करें' : 'Drag or use Left/Right arrows · Enter to launch'}
                  </span>
                </div>
                <div
                  aria-live="polite"
                  className="font-display text-2xl font-semibold tracking-[0.14em] uppercase sm:text-3xl"
                  style={{ color: activeZone.accent }}
                >
                  {activeZoneName}
                </div>
                <p className="text-sm font-medium text-white">
                  {isHi ? activeZone.disciplineHi : activeZone.discipline}
                </p>
                <p className="max-w-xl text-xs text-gold-400">
                  24–25 Dec 2026 · {isHi ? activeZone.storyRoleHi : activeZone.storyRole}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous system"
                  onClick={() => selectCarouselIndex(activeIndex - 1)}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-gold-500/40 bg-obsidian-900/90 text-gold-200 hover:border-emerald-400 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next system"
                  onClick={() => selectCarouselIndex(activeIndex + 1)}
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-gold-500/40 bg-obsidian-900/90 text-gold-200 hover:border-emerald-400 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <Button type="button" variant="primary" onClick={() => handlePortalEnter(activeZone.id)}>
                  <span>{isHi ? 'देखें' : 'View'}</span>
                  <ArrowRight className="h-4 w-4 text-obsidian-950" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ZONE_LIST.map((zone, idx) => {
              const zoneName = getZoneDisplayName(zone, franchiseNamesEnabled, locale);
              const active = focusedZoneId === zone.id || idx === activeIndex;
              return (
                <button
                  key={zone.id}
                  type="button"
                  data-zone-portal={zone.id}
                  onMouseEnter={() => {
                    setActiveIndex(idx);
                    setFocusedZoneId(zone.id);
                  }}
                  onMouseLeave={() => setFocusedZoneId(null)}
                  onFocus={() => {
                    setActiveIndex(idx);
                    setFocusedZoneId(zone.id);
                  }}
                  onBlur={() => setFocusedZoneId(null)}
                  onClick={() => handlePortalEnter(zone.id)}
                  className="group flex flex-col justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-900/75 p-5 text-left backdrop-blur-md transition-all duration-[var(--motion-ui)] hover:-translate-y-0.5 hover:border-gold-500/70 focus-visible:ring-2 focus-visible:ring-emerald-400"
                  style={{
                    borderTopWidth: '3px',
                    borderTopColor: zone.accent,
                    boxShadow: active ? `0 0 28px -6px ${zone.accent}55` : undefined,
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-lg font-semibold uppercase" style={{ color: zone.accent }}>
                        {zoneName}
                      </span>
                      <StatusPill tone="proposed">Proposed</StatusPill>
                    </div>
                    <p className="mt-2 text-sm font-medium text-white">
                      {isHi ? zone.disciplineHi : zone.discipline}
                    </p>
                    <p className="mt-1 text-xs text-gold-400">
                      24–25 Dec 2026 · {isHi ? zone.storyRoleHi : zone.storyRole}
                    </p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300 group-hover:underline">
                    <span>{isHi ? 'पोर्टल में प्रवेश करें' : 'Enter portal'}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Six-Panel City-Map Tapestry DOM twin synced to admin-controlled story_panels (separate from scores).
 * Includes Day 1 story beat context & non-destructive Restore Preview toggle.
 */
export function CityMapTapestrySection({
  locale,
  initialPanels,
  franchiseNamesEnabled,
}: {
  locale: 'en' | 'hi';
  initialPanels: StoryPanelDto[];
  franchiseNamesEnabled: boolean;
}) {
  const isHi = locale === 'hi';
  const [previewRestored, setPreviewRestored] = useState(false);

  function togglePreview() {
    const next = !previewRestored;
    setPreviewRestored(next);
    if (next) {
      void getWorldAudioManager().playSlot('risingShimmer');
      useWorldStore.getState().setStoryPanels(
        initialPanels.map((p, idx) => ({
          ...p,
          // Day 1 story beat: one blank panel survives blackout even during restore preview
          restorationStatus: idx === initialPanels.length - 1 ? 'fractured' : 'restored',
        })),
      );
    } else {
      useWorldStore.getState().setStoryPanels(initialPanels);
    }
  }

  return (
    <GlassPanel className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="type-micro text-gold-400">
            {isHi ? 'शहर मानचित्र टेपेस्ट्री · कहानी स्थिति (स्कोर से पृथक)' : 'City-Map Tapestry · Admin Story State (Separate from Competition Scores)'}
          </span>
          <h3 className="mt-1 font-display text-lg font-semibold text-gold-500 uppercase">
            {isHi ? 'छह-पैनल जोधपुर बहाली टेपेस्ट्री' : 'Six-Panel Illustrated Jodhpur Tapestry'}
          </h3>
        </div>
        <Button type="button" variant="secondary" onClick={togglePreview}>
          <Sparkles className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          {previewRestored
            ? isHi
              ? 'डेटाबेस स्थिति पर लौटें'
              : 'Reset to DB State'
            : isHi
              ? 'प्रोटोकॉल बहाली पूर्वावलोकन (Day 1)'
              : 'Preview Day 1 Map Restore'}
        </Button>
      </div>

      <p className="text-xs text-gold-400">
        {isHi
          ? 'दिन 1 कथा मोड़: पुनर्निर्माण के बावजूद एक रिक्त पैनल ब्लैकआउट के बाद भी शेष रहता है। सभी पैनल अवस्थाएँ एडमिन story_panels तालिका से नियंत्रित होती हैं।'
          : 'Day 1 story beat: one blank parchment panel survives the blackout even as districts restore. Live states are controlled strictly via story_panels.'}
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {initialPanels.map((panel, idx) => {
          const zone = ZONE_LIST.find((z) => z.id === panel.zoneId) ?? ZONE_LIST[0]!;
          const effectiveStatus = previewRestored
            ? idx === initialPanels.length - 1
              ? 'fractured'
              : 'restored'
            : panel.restorationStatus;
          const isRestored = effectiveStatus === 'restored';

          return (
            <div
              key={panel.zoneId}
              className={`relative overflow-hidden rounded-[4px] border p-4 transition-all duration-500 ${
                isRestored
                  ? 'border-gold-500/60 bg-obsidian-900/95'
                  : 'border-obsidian-600 bg-obsidian-950/90'
              }`}
            >
              {isRestored && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent animate-protocol-scan"
                />
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase" style={{ color: zone.accent }}>
                  {getZoneDisplayName(zone, franchiseNamesEnabled, locale)}
                </span>
                <StatusPill tone={isRestored ? 'success' : 'neutral'}>
                  {isRestored
                    ? isHi
                      ? 'पुनर्निर्मित'
                      : 'Restored'
                    : isHi
                      ? 'रिक्त चर्मपत्र'
                      : 'Blank Parchment'}
                </StatusPill>
              </div>
              <div className="mt-2 font-medium text-sm text-white">
                {isHi ? panel.cityLandmarkHi : panel.cityLandmark}
              </div>
              <div className="mt-1 text-xs text-gold-400">
                {isHi ? panel.panelTitleHi : panel.panelTitle}
              </div>
            </div>
          );
        })}
      </div>
    </GlassPanel>
  );
}

/**
 * Interactive Pass Comparison Table wrapper for Chapter 05 ensuring clear 3-tap booking CTA.
 */
export function PassComparisonTable({
  locale,
  passes,
}: {
  locale: 'en' | 'hi';
  passes: PublicPassOffer[];
}) {
  const isHi = locale === 'hi';
  return (
    <GlassPanel className="overflow-x-auto">
      <h3 className="mb-3 font-display text-base font-semibold text-gold-500 uppercase">
        {isHi ? 'सागा पास तुलना तालिका (अंतिम चयन)' : 'Saga Pass Comparison & Selection'}
      </h3>
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-gold-500/20 text-xs uppercase text-gold-400">
            <th className="py-2 pr-4">{isHi ? 'श्रेणी' : 'Tier'}</th>
            <th className="py-2 pr-4">{isHi ? 'सार्वजनिक मूल्य' : 'Public'}</th>
            <th className="py-2 pr-4">{isHi ? 'संस्थागत (मिन 5)' : 'Institution (Min 5)'}</th>
            <th className="py-2 pr-4">{isHi ? 'वैधता' : 'Validity'}</th>
            <th className="py-2">{isHi ? 'चयन' : 'Select'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gold-500/10 text-white">
          {passes.map((p) => (
            <tr key={p.id}>
              <td className="py-3 pr-4 font-semibold">{isHi ? p.publicNameHi : p.publicName}</td>
              <td className="py-3 pr-4 font-mono text-gold-300">
                ₹{Math.round(p.publicPricePaise / 100)}
              </td>
              <td className="py-3 pr-4 font-mono text-emerald-300">
                ₹{Math.round(p.institutionPricePaise / 100)}
              </td>
              <td className="py-3 pr-4 text-xs text-gold-400">
                {p.validityDays === 1
                  ? isHi
                    ? '1 दिन + 0 प्रतियोगिता'
                    : '1 day · spectator/common'
                  : p.competitiveChoices === 0
                    ? isHi
                      ? 'दोनों दिन + सामान्य'
                      : 'Both days · spectator/common'
                    : isHi
                      ? `दोनों दिन + ${p.competitiveChoices} प्रतियोगिता`
                      : `Both days + ${p.competitiveChoices} comp(s)`}
              </td>
              <td className="py-3">
                <ButtonLink href={`/register?pass=${p.id}`} variant="primary" size="md">
                  {isHi ? 'रुचि दर्ज करें' : 'Select tier'}
                </ButtonLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassPanel>
  );
}
