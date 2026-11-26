import { notFound } from 'next/navigation';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { computeInstitutionalStandings, getEventDayStore } from '@/lib/server/event-day-store';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function ResultsPage() {
  const flags = await getActiveFeatureFlags();
  if (!flags.public_results_enabled) {
    notFound();
  }

  const ed = getEventDayStore();
  const published = ed.results.filter((r) => r.isPublished && r.consentPublished);
  const schoolStandings = computeInstitutionalStandings('school');
  const collegeStandings = computeInstitutionalStandings('college');

  return (
    <div className="protocol-container space-y-8 py-12">
      <div>
        <StatusPill tone="success">VERIFIED COMPETITION RESULTS</StatusPill>
        <h1 className="type-h1 mt-2">OFFICIAL RESULTS &amp; TROPHY STANDINGS</h1>
        <p className="type-small text-gold-400">
          Published strictly after judge sign-off and participant name-publication consent (10 / 6 / 3 institutional points; best result per category).
        </p>
      </div>

      {published.length === 0 ? (
        <EmptyState
          title="No signed-off results published yet"
          description="Verified winners and delayed category updates will appear here after competition-lead sign-off."
        />
      ) : (
        <div className="space-y-4">
          {published.map((r) => (
            <GlassPanel key={r.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold text-gold-300">
                    Rank #{r.rank} · {r.eventId} ({r.divisionId})
                  </span>
                  {r.isDelayed && <StatusPill tone="warning">Delayed Official Update</StatusPill>}
                </div>
                <p className="mt-1 font-semibold text-white">
                  {r.participantDisplayName} — {r.institutionName}
                </p>
              </div>
              <span className="font-mono text-lg font-bold text-emerald-300">{r.finalScore} pts</span>
            </GlassPanel>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <GlassPanel className="space-y-3" data-testid="school-standings-card">
          <h2 className="type-h3 text-gold-300">School Division Trophy Standings</h2>
          {schoolStandings.length === 0 ? (
            <p className="text-xs text-gold-400">No school podium standings recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {schoolStandings.map((s) => (
                <li key={s.institutionId} className="flex justify-between border-b border-obsidian-700 pb-1">
                  <span className="text-white">
                    #{s.sharedRank} {s.institutionName} ({s.categoryWins} wins · {s.podiumCount} podiums)
                  </span>
                  <span className="font-mono font-semibold text-emerald-300">{s.pointsTotal} pts</span>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>

        <GlassPanel className="space-y-3" data-testid="college-standings-card">
          <h2 className="type-h3 text-gold-300">College Division Trophy Standings</h2>
          {collegeStandings.length === 0 ? (
            <p className="text-xs text-gold-400">No college podium standings recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {collegeStandings.map((c) => (
                <li key={c.institutionId} className="flex justify-between border-b border-obsidian-700 pb-1">
                  <span className="text-white">
                    #{c.sharedRank} {c.institutionName} ({c.categoryWins} wins · {c.podiumCount} podiums)
                  </span>
                  <span className="font-mono font-semibold text-emerald-300">{c.pointsTotal} pts</span>
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      </div>
    </div>
  );
}
