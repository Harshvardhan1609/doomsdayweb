import { requireRole } from '@/lib/server/authz';
import { getEventDayStore } from '@/lib/server/event-day-store';
import { AdminShell } from '@/components/admin/AdminShell';
import { CompetitionAndStoryManager } from '@/components/competition/CompetitionAndStoryManager';

export const dynamic = 'force-dynamic';

export default async function AdminCompetitionPage() {
  const actor = await requireRole(['super_admin', 'director', 'competition_lead'], {
    requireMfa: true,
  });
  const ed = getEventDayStore();

  return (
    <AdminShell actor={actor}>
      <CompetitionAndStoryManager
        submissions={ed.submissions}
        judgeAssignments={ed.judgeAssignments}
        scorecards={ed.scorecards}
        appeals={ed.appeals}
        results={ed.results}
        storyPanels={ed.storyPanels}
      />
    </AdminShell>
  );
}
