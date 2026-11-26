import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/authz';
import { getParticipantDashboardData } from '@/lib/server/data/dashboard';
import { getParticipantRegistrationContext } from '@/lib/server/data/registration';
import { getTicketsForUser } from '@/lib/server/payments-store';
import { getPaidLaunchGateState } from '@/lib/payments/gates';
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

  return (
    <ParticipantDashboard
      actor={actor}
      data={data}
      registrationContext={{
        ...regContext,
        paidSalesEnabled: gateState.allowed,
      }}
      issuedTickets={issuedTickets}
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
