import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function JudgePage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.judge, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/judge',
  });

  return (
    <div className="protocol-container space-y-6 py-10">
      <CapabilitySwitcher roles={actor.roles} currentPath="/judge" />

      <GlassPanel ornate className="space-y-4">
        <StatusPill tone="success">JUDGING DESK · MFA AAL2 VERIFIED</StatusPill>
        <h1 className="type-h1">COMPETITION SCORING DESK</h1>
        <p className="type-body text-gold-400">
          Conflict-of-interest declarations and rubric scorecards activate in Prompt 9.
        </p>
        <EmptyState
          title="No judge assignments scheduled yet"
          description="Assigned categories, conflict declarations, and rubrics will appear here once published."
        />
      </GlassPanel>
    </div>
  );
}
