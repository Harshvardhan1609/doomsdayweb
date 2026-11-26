import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { computeOccupancyStats, getEventDayStore } from '@/lib/server/event-day-store';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';
import { GateCheckinScanner } from '@/components/checkin/GateCheckinScanner';

export const dynamic = 'force-dynamic';

export default async function CheckInPage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.checkin, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/check-in',
  });

  const canExportRoster = actor.roles.some((r) =>
    ['super_admin', 'director', 'registration'].includes(r),
  );
  const initialOccupancy = computeOccupancyStats('2026-12-24');
  const initialConflicts = getEventDayStore().offlineConflicts;

  return (
    <div className="protocol-container space-y-6 py-10">
      <CapabilitySwitcher roles={actor.roles} currentPath="/check-in" />
      <GateCheckinScanner
        canExportRoster={canExportRoster}
        initialOccupancy={initialOccupancy}
        initialConflicts={initialConflicts}
      />
    </div>
  );
}
