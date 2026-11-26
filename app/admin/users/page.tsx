import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getAdminUsersPage } from '@/lib/server/data/admin';
import { UsersRolesManager } from '@/components/admin/UsersRolesManager';

export const dynamic = 'force-dynamic';

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const actor = await requireRole(ADMIN_MODULE_ROLES.users, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/users',
  });

  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);
  const pageSize = 20;
  const { rows, total } = await getAdminUsersPage({ actor, page, pageSize });
  const canGrantRoles =
    actor.roles.includes('super_admin') || actor.roles.includes('director');

  return (
    <UsersRolesManager
      rows={rows}
      total={total}
      page={page}
      pageSize={pageSize}
      canGrantRoles={canGrantRoles}
    />
  );
}
