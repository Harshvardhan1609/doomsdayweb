import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES, getAllowedAdminModules } from '@/lib/domain/roles';
import { getAdminEditionOverview, getAdminUsersPage } from '@/lib/server/data/admin';
import { GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.admin, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin',
  });

  const [usersPage, editionData] = await Promise.all([
    getAdminUsersPage({ actor, page: 1, pageSize: 20 }),
    getAdminEditionOverview(),
  ]);

  const modules = getAllowedAdminModules(actor.roles);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <StatusPill tone="proposed">STAFF COMMAND CENTER · NO MOCK DATA</StatusPill>
        <h1 className="type-h1">ADMIN OVERVIEW</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <GlassPanel>
          <p className="type-micro text-gold-400">Permitted modules</p>
          <p className="mt-2 text-[28px] font-semibold text-white tabular-nums">{modules.length}</p>
        </GlassPanel>
        <GlassPanel>
          <p className="type-micro text-gold-400">Profiles loaded</p>
          <p className="mt-2 text-[28px] font-semibold text-white tabular-nums">{usersPage.total}</p>
        </GlassPanel>
        <GlassPanel>
          <p className="type-micro text-gold-400">Edition lifecycle</p>
          <p className="mt-2 font-mono text-[18px] text-gold-300 uppercase">
            {editionData.edition?.lifecycleStatus ?? 'draft (unpushed)'}
          </p>
        </GlassPanel>
      </div>
    </div>
  );
}
