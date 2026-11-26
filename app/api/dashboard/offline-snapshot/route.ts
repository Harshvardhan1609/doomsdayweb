import { NextResponse } from 'next/server';
import { getAuthenticatedActor } from '@/lib/server/authz';
import { getTicketsForUser } from '@/lib/server/payments-store';
import { formatIST } from '@/lib/config/time';
import { getParticipantDashboardData } from '@/lib/server/data/dashboard';

export const runtime = 'nodejs';

export async function GET() {
  const actor = await getAuthenticatedActor();
  if (!actor) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  const [tickets, dashboard] = await Promise.all([
    getTicketsForUser(actor.id),
    getParticipantDashboardData(actor),
  ]);

  const syncedAtUtc = new Date().toISOString();
  return NextResponse.json(
    {
      profileId: actor.id,
      fullName: actor.fullName || actor.email,
      syncedAtUtc,
      syncedAtIst: formatIST(syncedAtUtc, 'datetime', 'en'),
      tickets: tickets.map((t) => ({
        id: t.id,
        ticketCode: t.ticketCode,
        passTitleEn: t.passTitleEn,
        passTitleHi: t.passTitleHi,
        pricePaidPaise: t.pricePaidPaise,
        holderName: t.holderName,
        validityDates: t.validityDates,
        bookedEventTitles: t.bookedEventTitles,
        qrPayload: t.qrPayload,
        qrSvg: t.qrSvg,
        status: t.status,
      })),
      itinerary: dashboard.itinerarySessions,
    },
    {
      headers: {
        'Cache-Control': 'private, no-store',
        Vary: 'Cookie',
      },
    },
  );
}
