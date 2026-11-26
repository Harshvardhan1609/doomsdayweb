import { requireRole } from '@/lib/server/authz';
import { getFinanceAdminSnapshot } from '@/lib/server/data/finance';
import { AdminShell } from '@/components/admin/AdminShell';
import { FinanceManager } from '@/components/admin/FinanceManager';

export const dynamic = 'force-dynamic';

export default async function AdminFinancePage() {
  const actor = await requireRole(['super_admin', 'director', 'finance'], { requireMfa: true });
  const snapshot = await getFinanceAdminSnapshot();

  return (
    <AdminShell actor={actor}>
      <FinanceManager initialSnapshot={snapshot} currentActorId={actor.id} />
    </AdminShell>
  );
}
