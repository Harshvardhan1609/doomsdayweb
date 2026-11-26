import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/authz';
import { getParticipantDashboardData } from '@/lib/server/data/dashboard';
import { getParticipantRegistrationContext } from '@/lib/server/data/registration';
import { getTicketsForUser } from '@/lib/server/payments-store';
import { getPaidLaunchGateState } from '@/lib/payments/gates';
import { getOpsHarnessStore } from '@/lib/server/ops-store';
import { ParticipantDashboard } from '@/components/dashboard/ParticipantDashboard';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const actor = await requireUser({ redirectToLogin: true });
  const [data, regContext, issuedTickets, gateState, t] = await Promise.all([
    getParticipantDashboardData(actor),
    getParticipantRegistrationContext(actor),
    getTicketsForUser(actor.id),
    getPaidLaunchGateState(),
    getTranslations('dashboard'),
  ]);

  const myVolunteer = getOpsHarnessStore().volunteers.find(
    (v) => v.profileId === actor.id || v.email === actor.email.toLowerCase(),
  );

  return (
    <ParticipantDashboard
      actor={actor}
      data={data}
      registrationContext={{
        ...regContext,
        paidSalesEnabled: gateState.allowed,
      }}
      issuedTickets={issuedTickets}
      volunteerSummary={
        myVolunteer
          ? {
              id: myVolunteer.id,
              fullName: myVolunteer.fullName,
              status: myVolunteer.status,
              preferredShift: myVolunteer.preferredShift,
              preferredPost1: myVolunteer.preferredPost1,
              acceptedByVolunteerAt: myVolunteer.acceptedByVolunteerAt,
              hasEmergencyContact: Boolean(myVolunteer.emergencyContact),
            }
          : null
      }
      copy={{
        title: t('title'),
        tabs: {
          overview: t('tabs.overview'),
          tickets: t('tabs.tickets'),
          team: t('tabs.team'),
          itinerary: t('tabs.itinerary'),
          submissions: t('tabs.submissions'),
          support: t('tabs.support'),
        },
        emptyTickets: t('emptyTickets'),
        emptyTeam: t('emptyTeam'),
        emptyItinerary: t('emptyItinerary'),
        emptySubmissions: t('emptySubmissions'),
        emptySupport: t('emptySupport'),
      }}
    />
  );
}
