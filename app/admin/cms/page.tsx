import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getCmsDashboardData } from '@/lib/server/data/cms';
import { CmsManager } from '@/components/admin/CmsManager';

export const dynamic = 'force-dynamic';

export default async function AdminCmsPage() {
  const actor = await requireRole(ADMIN_MODULE_ROLES.cms, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/cms',
  });

  const data = await getCmsDashboardData(actor);
  return <CmsManager initialData={data} />;
}
