import { requireRole } from '@/lib/server/authz';
import { getOpsHarnessStore } from '@/lib/server/ops-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { MarketplaceManager } from '@/components/ops/MarketplaceManager';

export const dynamic = 'force-dynamic';

export default async function AdminMarketplacePage() {
  const actor = await requireRole(['super_admin', 'director', 'sponsor_vendor_manager', 'finance'], {
    requireMfa: true,
  });
  const store = getOpsHarnessStore();

  return (
    <AdminShell actor={actor}>
      <MarketplaceManager
        bays={store.stalls}
        vendors={store.vendors}
        allocations={store.allocations}
      />
    </AdminShell>
  );
}
