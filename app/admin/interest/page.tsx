import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getInterestAdminData } from '@/lib/server/data/interest';
import { InterestAdminTable } from '@/components/admin/InterestAdminTable';

export const dynamic = 'force-dynamic';

export default async function AdminInterestPage() {
  const actor = await requireRole(ADMIN_MODULE_ROLES.interest, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/interest',
  });

  const snapshot = await getInterestAdminData(actor);
  return <InterestAdminTable snapshot={snapshot} />;
}
