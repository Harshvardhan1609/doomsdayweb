import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getAdminEditionOverview } from '@/lib/server/data/admin';
import { formatIST } from '@/lib/config/time';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminEditionPage() {
  await requireRole(ADMIN_MODULE_ROLES.edition, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/edition',
  });

  const { edition, launchGates } = await getAdminEditionOverview();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h2">EDITION SETTINGS &amp; LAUNCH GATES</h1>
        <p className="type-small text-gold-400">
          Read-only view of edition status, proposed deadlines (IST), and approval gates.
        </p>
      </div>

      {edition ? (
        <GlassPanel className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="type-h3 text-gold-300">{edition.name}</h2>
            <StatusPill tone="proposed">{edition.lifecycleStatus}</StatusPill>
          </div>
          <p className="text-[14px] text-white">
            Window: {formatIST(edition.startsAt, 'datetime')} → {formatIST(edition.endsAt, 'datetime')} · Venue confirmed:{' '}
            <span className="font-mono">{String(edition.venueConfirmed)}</span>
          </p>
          <dl className="grid gap-3 border-t border-obsidian-600 pt-4 sm:grid-cols-2">
            {Object.entries(edition.deadlineConfig).map(([k, v]) => (
              <div key={k} className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3">
                <dt className="font-mono text-[11px] text-gold-400 uppercase">{k}</dt>
                <dd className="mt-1 text-[13px] text-white">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </GlassPanel>
      ) : (
        <EmptyState
          title="Edition record not pushed to remote Postgres yet"
          description="Proposed edition deadlines and launch gates are ready in supabase/seed.sql."
        />
      )}

      {launchGates.length > 0 && (
        <GlassPanel className="space-y-3">
          <h2 className="type-h3 text-gold-300">Operational Launch Gates (Read-Only)</h2>
          <div className="space-y-2">
            {launchGates.map((gate) => (
              <div
                key={gate.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3"
              >
                <div>
                  <p className="text-[14px] font-medium text-white">{gate.name}</p>
                  <p className="font-mono text-[11px] text-gold-400">
                    Due: {formatIST(gate.dueAt, 'datetime')}
                  </p>
                </div>
                <StatusPill tone={gate.status === 'approved' ? 'success' : 'warning'}>
                  {gate.status}
                </StatusPill>
              </div>
            ))}
          </div>
        </GlassPanel>
      )}
    </div>
  );
}
