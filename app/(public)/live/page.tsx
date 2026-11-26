import type { Metadata } from 'next';
import { SEED_SESSIONS } from '@/lib/domain/seed-catalogue';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { getEventDayStore } from '@/lib/server/event-day-store';
import { getCountdownToFestival, formatIST } from '@/lib/config/time';
import { ButtonLink, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Stage Live Screen (/live) | SINVERSE DOOMSDAY',
  alternates: { canonical: '/live' },
};

export default async function LiveStagePage({
  searchParams,
}: {
  searchParams: Promise<{ fallback?: string }>;
}) {
  const sp = await searchParams;
  const printFallbackMode = sp.fallback === 'print';
  const [flags, ed] = await Promise.all([
    getActiveFeatureFlags(),
    Promise.resolve(getEventDayStore()),
  ]);

  const countdown = getCountdownToFestival();
  const signedOffAwards = flags.public_results_enabled
    ? ed.results.filter((r) => r.isPublished && r.consentPublished)
    : [];
  const restoredCount = ed.storyPanels.filter((p) => p.restorationStatus === 'restored').length;

  return (
    <div
      data-testid="live-stage-screen"
      className={`protocol-container space-y-8 py-10 ${printFallbackMode ? 'bg-white text-black print:bg-white' : ''}`}
    >
      {ed.emergencyNoticeActive && ed.emergencyNoticeText && (
        <div
          role="alert"
          data-testid="live-emergency-banner"
          className="rounded-[4px] border-2 border-sin-red-500 bg-obsidian-950 p-4 text-white"
        >
          <p className="inline-block rounded-[2px] bg-sin-red-700 px-2 py-0.5 font-mono text-xs font-bold text-white uppercase">
            OFFICIAL SAFETY NOTICE
          </p>
          <p className="mt-1 text-base font-semibold">{ed.emergencyNoticeText}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-obsidian-600 pb-6">
        <div>
          <StatusPill tone="success">MAIN STAGE LIVE DISPLAY · IST</StatusPill>
          <h1 className="type-h1 mt-2">SINVERSE DOOMSDAY · THE LAST PROTOCOL</h1>
          <p className="font-mono text-sm text-gold-300">
            Countdown: {countdown.days}d {countdown.hours}h {countdown.minutes}m · Map Restoration:{' '}
            {restoredCount}/{ed.storyPanels.length} Panels
          </p>
        </div>

        <div className="flex gap-2">
          <ButtonLink href={printFallbackMode ? '/live' : '/live?fallback=print'} variant="secondary">
            {printFallbackMode ? 'Obsidian Projector Mode' : 'Printed-Panel Fallback Mode'}
          </ButtonLink>
        </div>
      </div>

      {/* Story Map & Finale Unfold */}
      <section aria-labelledby="live-story-map" className="space-y-4">
        <h2 id="live-story-map" className="type-h2 text-gold-300">
          Jodhpur City Map Restoration ({restoredCount === ed.storyPanels.length ? 'LAST PROTOCOL FINALE UNFOLDED' : 'IN PROGRESS'})
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ed.storyPanels.map((panel) => (
            <GlassPanel
              key={panel.zoneId}
              className={panel.restorationStatus === 'restored' ? 'border-emerald-400/70' : 'border-obsidian-600'}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-sm tracking-[0.14em] text-gold-300 uppercase">
                  {panel.panelTitle}
                </span>
                <StatusPill tone={panel.restorationStatus === 'restored' ? 'success' : panel.day1BlankBeat ? 'warning' : 'neutral'}>
                  {panel.day1BlankBeat ? 'DAY-1 BLANK BEAT' : panel.restorationStatus}
                </StatusPill>
              </div>
              <p className="mt-2 text-base font-semibold text-white">{panel.cityLandmark}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* Now & Next Schedule */}
      <section aria-labelledby="live-now-next" className="space-y-3">
        <h2 id="live-now-next" className="type-h3 text-gold-300">Zone Programme Highlights (IST)</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {SEED_SESSIONS.slice(0, 6).map((s) => (
            <GlassPanel key={s.id} className="space-y-1 text-xs">
              <p className="font-mono text-emerald-300">{formatIST(s.startsAtIso, 'datetime')}</p>
              <p className="font-semibold text-white">{s.title}</p>
              <p className="text-gold-400">{s.roomName}</p>
            </GlassPanel>
          ))}
        </div>
      </section>

      {/* Awards Sequence strictly from signed-off published results */}
      <section aria-labelledby="live-awards" className="space-y-3">
        <h2 id="live-awards" className="type-h3 text-gold-300">Official Awards Ceremony Feed</h2>
        {signedOffAwards.length === 0 ? (
          <GlassPanel className="text-xs text-gold-400">
            Awards feed opens strictly after competition-lead sign-off and public results release. No unverified or provisional winners shown.
          </GlassPanel>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {signedOffAwards.map((r) => (
              <GlassPanel key={r.id} className="border-gold-500/50">
                <p className="font-mono text-xs text-emerald-300">
                  RANK #{r.rank} · {r.eventId.toUpperCase()} ({r.divisionId.toUpperCase()})
                </p>
                <p className="mt-1 text-lg font-bold text-white">{r.participantDisplayName}</p>
                <p className="text-xs text-gold-400">{r.institutionName}</p>
              </GlassPanel>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
