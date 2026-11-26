import { getTranslations } from 'next-intl/server';
import { requireUser } from '@/lib/server/authz';
import { getParticipantDashboardData } from '@/lib/server/data/dashboard';
import { ParticipantDashboard } from '@/components/dashboard/ParticipantDashboard';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const actor = await requireUser({ redirectToLogin: true });
  const data = await getParticipantDashboardData(actor);
  const t = await getTranslations('dashboard');

  return (
    <ParticipantDashboard
      actor={actor}
      data={data}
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
