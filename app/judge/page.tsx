import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { getEventDayStore } from '@/lib/server/event-day-store';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';
import { JudgePortal } from '@/components/competition/JudgePortal';

export const dynamic = 'force-dynamic';

export default async function JudgePage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.judge, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/judge',
  });

  const ed = getEventDayStore();
  const isLeadOrDirector = actor.roles.some((r) =>
    ['super_admin', 'director', 'competition_lead'].includes(r),
  );
  const scopedAssignments = isLeadOrDirector
    ? ed.judgeAssignments
    : ed.judgeAssignments.filter((a) => a.judgeProfileId === actor.id);

  return (
    <div className="protocol-container space-y-6 py-10">
      <CapabilitySwitcher roles={actor.roles} currentPath="/judge" />
      <JudgePortal
        assignments={scopedAssignments}
        submissions={ed.submissions}
        scorecards={ed.scorecards}
      />
    </div>
  );
}
