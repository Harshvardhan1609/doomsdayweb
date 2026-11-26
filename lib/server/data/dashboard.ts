import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import type { AuthenticatedActor, ParticipantDashboardData } from '@/lib/domain/types';

export type { ParticipantDashboardData };

export async function getParticipantDashboardData(
  actor: AuthenticatedActor,
): Promise<ParticipantDashboardData> {
  const empty: ParticipantDashboardData = {
    applications: [],
    tickets: [],
    delegations: [],
    itinerarySessions: [],
    submissions: [],
    supportCases: [],
  };

  if (actor.isTestHarness) {
    return empty;
  }

  try {
    const admin = createSupabaseAdminClient();
    // Always scope explicitly to actor.id (no cross-user leaks)
    const [appsRes, ticketsRes, delRes] = await Promise.all([
      admin
        .from('applications')
        .select('id, pass_type_id, status, created_at')
        .eq('applicant_profile_id', actor.id)
        .order('created_at', { ascending: false }),
      admin
        .from('tickets')
        .select('id, ticket_code, pass_type_id, status')
        .eq('profile_id', actor.id),
      admin
        .from('delegations')
        .select('id, delegation_code, status')
        .eq('captain_profile_id', actor.id),
    ]);

    return {
      applications: (appsRes.data ?? []) as ParticipantDashboardData['applications'],
      tickets: (ticketsRes.data ?? []) as ParticipantDashboardData['tickets'],
      delegations: (delRes.data ?? []) as ParticipantDashboardData['delegations'],
      itinerarySessions: [],
      submissions: [],
      supportCases: [],
    };
  } catch {
    return empty;
  }
}
