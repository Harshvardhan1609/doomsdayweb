import { requireRole } from '@/lib/server/authz';
import { ADMIN_MODULE_ROLES } from '@/lib/domain/roles';
import { getAdminRegistrationsSnapshot } from '@/lib/server/data/registration';
import { RegistrationsManager } from '@/components/admin/RegistrationsManager';

export const dynamic = 'force-dynamic';

export default async function AdminRegistrationsPage() {
  await requireRole(ADMIN_MODULE_ROLES.registrations, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/admin/registrations',
  });

  const snapshot = await getAdminRegistrationsSnapshot();
  return <RegistrationsManager snapshot={snapshot} />;
}
