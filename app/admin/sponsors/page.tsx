import { requireRole } from '@/lib/server/authz';
import { getOpsHarnessStore } from '@/lib/server/ops-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { SponsorsManager } from '@/components/ops/SponsorsManager';

export const dynamic = 'force-dynamic';

export default async function AdminSponsorsPage() {
  const actor = await requireRole(
    ['super_admin', 'director', 'sponsor_vendor_manager', 'finance', 'content_editor'],
    { requireMfa: true },
  );
  const store = getOpsHarnessStore();

  return (
    <AdminShell actor={actor}>
      <SponsorsManager sponsors={store.sponsors} />
    </AdminShell>
  );
}
