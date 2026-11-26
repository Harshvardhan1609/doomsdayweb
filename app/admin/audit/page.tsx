import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getAdminAuditPage } from '@/lib/server/data/admin';
import { AuditLogViewer } from '@/components/admin/AuditLogViewer';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const actor = await requireRole(ADMIN_MODULE_ROLES.audit, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/audit',
  });

  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? '1', 10) || 1);
  const pageSize = 25;
  const { rows, total } = await getAdminAuditPage({ actor, page, pageSize });

  return <AuditLogViewer rows={rows} total={total} page={page} pageSize={pageSize} />;
}
