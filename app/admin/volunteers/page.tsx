import { requireRole } from '@/lib/server/authz';
import { computeShiftCoverageSummary, getOpsHarnessStore } from '@/lib/server/ops-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { VolunteerOpsManager } from '@/components/ops/VolunteerOpsManager';

export const dynamic = 'force-dynamic';

export default async function AdminVolunteersPage() {
  const actor = await requireRole(['super_admin', 'director', 'volunteer_lead', 'welfare_officer'], {
    requireMfa: true,
  });
  const store = getOpsHarnessStore();
  const coverage = computeShiftCoverageSummary();

  return (
    <AdminShell actor={actor}>
      <VolunteerOpsManager
        volunteers={store.volunteers}
        shifts={store.shifts}
        assignments={store.assignments}
        coverage={coverage}
        certificates={store.certificates}
      />
    </AdminShell>
  );
}
