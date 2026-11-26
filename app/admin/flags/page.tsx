import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getAdminFlags } from '@/lib/server/data/admin';
import { FeatureFlagsManager } from '@/components/admin/FeatureFlagsManager';

export const dynamic = 'force-dynamic';

export default async function AdminFlagsPage() {
  const actor = await requireRole(ADMIN_MODULE_ROLES.flags, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/flags',
  });

  const flags = await getAdminFlags(actor);
  return <FeatureFlagsManager flags={flags} />;
}
