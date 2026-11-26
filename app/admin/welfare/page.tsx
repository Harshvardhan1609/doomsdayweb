import { requireRole } from '@/lib/server/authz';
import { getEventDayStore } from '@/lib/server/event-day-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { WelfareRegisterManager } from '@/components/admin/WelfareRegisterManager';

export const dynamic = 'force-dynamic';

export default async function AdminWelfarePage() {
  const actor = await requireRole(['super_admin', 'director', 'welfare_officer'], {
    requireMfa: true,
  });

  return (
    <AdminShell actor={actor}>
      <WelfareRegisterManager incidents={getEventDayStore().welfareIncidents} />
    </AdminShell>
  );
}
