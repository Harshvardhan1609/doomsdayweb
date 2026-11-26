import { requireRole } from '@/lib/server/authz';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export const dynamic = 'force-dynamic';

export default async function CheckInPage() {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.checkin, {
    requireMfa: true,
    redirectOnFailure: true,
    nextPath: '/check-in',
  });

  return (
    <div className="protocol-container space-y-6 py-10">
      <CapabilitySwitcher roles={actor.roles} currentPath="/check-in" />

      <GlassPanel ornate className="space-y-4">
        <StatusPill tone="success">CHECK-IN DESK · MFA AAL2 VERIFIED</StatusPill>
        <h1 className="type-h1">GATE CHECK-IN SCANNER</h1>
        <p className="type-body text-gold-400">
          QR scanner and offline roster reconciliation activate in Prompt 8 once ticket issuance is enabled.
        </p>
        <EmptyState
          title="No active check-in session"
          description="Ticket sales and gate scanning remain closed until venue and launch-gate approvals pass."
        />
      </GlassPanel>
    </div>
  );
}
