import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES, getAllowedAdminModules } from '@/lib/domain/roles';
import { getAdminUsersPage } from '@/lib/server/data/admin';
import { getOrganizerCommandMetrics } from '@/lib/server/event-day-store';
import { OrganizerCommandCenter } from '@/components/admin/OrganizerCommandCenter';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.admin, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin',
  });

  const [usersPage, commandMetrics] = await Promise.all([
    getAdminUsersPage({ actor, page: 1, pageSize: 20 }),
    Promise.resolve(getOrganizerCommandMetrics()),
  ]);

  const modules = getAllowedAdminModules(actor.roles);
  const canManageGovernance = actor.roles.some((r) => r === 'super_admin' || r === 'director');

  return (
    <OrganizerCommandCenter
      canManageGovernance={canManageGovernance}
      permittedModulesCount={modules.length}
      profilesCount={usersPage.total}
      actuals={commandMetrics.actuals}
      targets={commandMetrics.targets}
      launchGates={commandMetrics.launchGates}
      editionStatus={commandMetrics.editionStatus}
      emergencyNoticeActive={commandMetrics.emergencyNoticeActive}
      emergencyNoticeText={commandMetrics.emergencyNoticeText}
      isArchiveMode={commandMetrics.isArchiveMode}
      lastRetentionPurgeAt={commandMetrics.lastRetentionPurgeAt}
    />
  );
}
