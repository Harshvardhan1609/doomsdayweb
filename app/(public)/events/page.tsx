import type { Metadata } from 'next';
import Link from 'next/link';
import { getLocale } from 'next-intl/server';
import { Calendar, Search, ShieldAlert, Users } from 'lucide-react';
import { ZONES, ZONE_LIST, getZoneDisplayName } from '@/lib/config/zones';
import { formatIST } from '@/lib/config/time';
import {
  getActiveFeatureFlags,
  getAllEventsData,
  getAllSessionsData,
} from '@/lib/server/data/public';
import { Button, ButtonLink, EmptyState, GlassPanel, StatusPill, ZoneBadge } from '@/components/ui';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Events Directory | SINVERSE DOOMSDAY — THE LAST PROTOCOL',
  description:
    'Explore all proposed competitions, common activities, and festival showcases across six systems for 24–25 December 2026 in Jodhpur.',
  alternates: { canonical: '/events' },
};

export default async function EventsDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    zone?: string;
    date?: string;
    division?: string;
    teamSize?: string;
    pass?: string;
    status?: string;
    availability?: string;
  }>;
}) {
  const params = await searchParams;
  const locale = (await getLocale()) === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';

  const [flags, events, sessions] = await Promise.all([
    getActiveFeatureFlags(),
    getAllEventsData(),
    getAllSessionsData(),
  ]);

  const query = (params.q ?? '').trim().toLowerCase();
  const filtered = events.filter((ev) => {
    if (params.zone && ev.zoneId !== params.zone) return false;
    if (params.pass && ev.passNeeded !== params.pass) return false;
    if (params.status === 'hold' && ev.permissionStatus !== 'hold') return false;
    if (params.status === 'open' && ev.permissionStatus !== 'open') return false;
    if (params.division === 'school' && ev.requires18Plus) return false;
    if (params.teamSize === 'solo' && ev.teamMaxSize > 1) return false;
    if (params.teamSize === 'team' && ev.teamMaxSize <= 1) return false;
    if (params.availability === 'available' && ev.capTotal !== null && ev.capTotal - ev.committedCount <= 0) {
      return false;
    }
    if (params.date) {
      const evSessions = sessions.filter((s) => s.eventId === ev.id);
      const matchesDay =
        (params.date === '2026-12-24' && evSessions.some((s) => s.dayKey === 'day1')) ||
        (params.date === '2026-12-25' && evSessions.some((s) => s.dayKey === 'day2'));
      if (!matchesDay) return false;
    }
    if (query) {
      const hay = `${ev.title} ${ev.titleHi} ${ev.summary} ${ev.summaryHi} ${ev.id}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  return (
    <div className="protocol-container space-y-8 py-12">
      <header className="space-y-3 border-b border-obsidian-600 pb-6">
        <StatusPill tone="proposed">
          {isHi ? 'प्रस्तावित कार्यक्रम · 24–25 दिसंबर 2026' : 'PROPOSED DIRECTORY · 24–25 DEC 2026'}
        </StatusPill>
        <h1 className="type-h1">{isHi ? 'इवेंट्स निर्देशिका' : 'EVENTS DIRECTORY'}</h1>
        <p className="type-body max-w-3xl text-gold-400">
          {isHi
            ? 'सभी प्रतियोगिताएँ, सामान्य गतिविधियाँ और मंच कार्यक्रम प्रस्तावित हैं। परिसर और प्रकाशक अनुमति के बाद सशुल्क बुकिंग खुलेगी।'
            : 'All competitions, common activities, and festival showcases from the guide. Dates and venue (Jodhpur campus to be announced) remain proposed until approvals pass.'}
        </p>
      </header>

      {/* Shareable URL Filter Form (works with or without JS) */}
      <GlassPanel as="section" className="p-5">
        <form method="get" action="/events" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-q" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'खोजें' : 'Search'}
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-gold-400"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                id="ev-q"
                name="q"
                defaultValue={params.q ?? ''}
                placeholder={isHi ? 'नाम या कीवर्ड...' : 'Event or discipline...'}
                className="min-h-[44px] w-full rounded-[2px] border border-obsidian-600 bg-obsidian-950 py-2 pr-3 pl-9 text-[15px] text-white"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-zone" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'ज़ोन / विधा' : 'Zone / Discipline'}
            </label>
            <select
              id="ev-zone"
              name="zone"
              defaultValue={params.zone ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'सभी ज़ोन' : 'All zones'}</option>
              {ZONE_LIST.map((z) => (
                <option key={z.id} value={z.id}>
                  {getZoneDisplayName(z, flags.franchise_names_enabled, locale)} —{' '}
                  {isHi ? z.disciplineHi : z.discipline}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-date" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'तिथि' : 'Date'}
            </label>
            <select
              id="ev-date"
              name="date"
              defaultValue={params.date ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'दोनों तिथियाँ' : 'Any date'}</option>
              <option value="2026-12-24">Day 1 · 24 Dec 2026</option>
              <option value="2026-12-25">Day 2 · 25 Dec 2026</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-pass" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'आवश्यक पास' : 'Pass needed'}
            </label>
            <select
              id="ev-pass"
              name="pass"
              defaultValue={params.pass ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'सभी पास' : 'All pass types'}</option>
              <option value="day">{isHi ? 'एक दिवसीय / शामिल' : 'Day Access / Included'}</option>
              <option value="two_day">{isHi ? 'दो दिवसीय' : 'Two-Day Access'}</option>
              <option value="competitor">{isHi ? 'प्रतियोगी / मल्टी-इवेंट' : 'Competitor / Multi-Event'}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-div" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'विभाग' : 'Division'}
            </label>
            <select
              id="ev-div"
              name="division"
              defaultValue={params.division ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'सभी विभाग' : 'All divisions'}</option>
              <option value="school">{isHi ? 'विद्यालय (कक्षा 6–12)' : 'School (Classes 6–12)'}</option>
              <option value="college">{isHi ? 'महाविद्यालय / मुक्त' : 'College / Open'}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-size" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'टीम आकार' : 'Format'}
            </label>
            <select
              id="ev-size"
              name="teamSize"
              defaultValue={params.teamSize ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'एकल व टीम' : 'Solo & Team'}</option>
              <option value="solo">{isHi ? 'एकल / सीट' : 'Solo / Individual'}</option>
              <option value="team">{isHi ? 'टीम / समूह' : 'Team / Group'}</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="ev-status" className="text-[13px] font-medium text-gold-300">
              {isHi ? 'अनुमति स्थिति' : 'Permission status'}
            </label>
            <select
              id="ev-status"
              name="status"
              defaultValue={params.status ?? ''}
              className="min-h-[44px] rounded-[2px] border border-obsidian-600 bg-obsidian-950 px-3 text-[15px] text-white"
            >
              <option value="">{isHi ? 'सभी स्थितियाँ' : 'All statuses'}</option>
              <option value="open">{isHi ? 'प्रस्तावित / खुला' : 'Proposed open'}</option>
              <option value="hold">{isHi ? 'अनुमति लंबित (ई-स्पोर्ट्स)' : 'Permission pending (Esports)'}</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <Button type="submit" variant="primary" className="flex-1">
              {isHi ? 'फ़िल्टर लागू करें' : 'Apply filters'}
            </Button>
            <ButtonLink href="/events" variant="secondary">
              {isHi ? 'रीसेट' : 'Reset'}
            </ButtonLink>
          </div>
        </form>
      </GlassPanel>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          title={isHi ? 'कोई इवेंट नहीं मिला' : 'No matching events'}
          description={isHi ? 'फ़िल्टर बदलकर पुनः प्रयास करें।' : 'Adjust or reset your filters to view all proposed events.'}
          action={
            <ButtonLink href="/events" variant="secondary">
              {isHi ? 'सभी इवेंट्स देखें' : 'Show all events'}
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((ev) => {
            const zone = ZONES[ev.zoneId];
            const evSessions = sessions.filter((s) => s.eventId === ev.id);
            const firstSession = evSessions[0];
            const isEsportsHold =
              (ev.id === 'bgmi' || ev.id === 'valorant') && !flags.esports_sales_enabled;
            const remaining =
              ev.capTotal !== null ? Math.max(0, ev.capTotal - ev.committedCount) : null;

            const teamLabel =
              ev.teamMinSize === ev.teamMaxSize
                ? ev.teamMinSize === 1
                  ? '1'
                  : `${ev.teamMinSize}`
                : `${ev.teamMinSize}–${ev.teamMaxSize}`;

            const passLabel =
              ev.passNeeded === 'competitor'
                ? isHi
                  ? 'प्रतियोगी / मल्टी-इवेंट'
                  : 'Competitor / Multi-Event'
                : ev.isCommonActivity
                  ? isHi
                    ? 'सामान्य गतिविधि (वैध पास)'
                    : 'Common activity (valid pass)'
                  : isHi
                    ? 'वैध पास में शामिल'
                    : 'Included with valid pass';

            return (
              <article
                key={ev.id}
                className="flex flex-col justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-800 p-6"
                style={{ borderTopWidth: '3px', borderTopColor: zone.accent }}
              >
                <div className="space-y-4">
                  {/* Original geometric art slot */}
                  <div className="flex items-center justify-between gap-2">
                    <ZoneBadge
                      zone={zone}
                      franchiseNamesEnabled={flags.franchise_names_enabled}
                      locale={locale}
                    />
                    <StatusPill tone={isEsportsHold ? 'warning' : 'proposed'}>
                      {isEsportsHold
                        ? isHi
                          ? 'अनुमति लंबित'
                          : 'Permission pending'
                        : isHi
                          ? 'प्रस्तावित'
                          : 'Proposed'}
                    </StatusPill>
                  </div>

                  <div>
                    <h2 className="type-h3 text-white">
                      <Link href={`/events/${ev.id}`} className="hover:text-emerald-200 hover:underline">
                        {isHi ? ev.titleHi : ev.title}
                      </Link>
                    </h2>
                    <p className="mt-1.5 text-[14px] text-gold-400">
                      {isHi ? ev.summaryHi : ev.summary}
                    </p>
                  </div>

                  <dl className="space-y-1.5 border-t border-obsidian-600 pt-3 text-[13px]">
                    {firstSession && (
                      <div className="flex items-center justify-between gap-2">
                        <dt className="inline-flex items-center gap-1.5 text-gold-400">
                          <Calendar className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                          {isHi ? 'समय (IST)' : 'Schedule'}
                        </dt>
                        <dd className="text-right font-mono text-[12px] text-gold-300">
                          {formatIST(firstSession.startsAtIso, 'datetime', locale)}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <dt className="inline-flex items-center gap-1.5 text-gold-400">
                        <Users className="h-3.5 w-3.5 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
                        {isHi ? 'आकार' : 'Entry size'}
                      </dt>
                      <dd className="text-right text-white">
                        {teamLabel} {ev.reserveAllowed > 0 ? `+ ${ev.reserveAllowed} reserve` : ''} ({ev.bookingUnit})
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-gold-400">{isHi ? 'क्षमता / शेष' : 'Cap / Remaining'}</dt>
                      <dd className="text-right font-mono text-[12px] text-emerald-200">
                        {ev.capTotal !== null ? `${remaining} / ${ev.capTotal}` : isHi ? 'पास क्षमता' : 'Pass capacity'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-gold-400">{isHi ? 'आयु नियम' : 'Age rule'}</dt>
                      <dd className="text-right text-white">
                        {ev.requires18Plus
                          ? isHi
                            ? '18+ प्रस्तावित'
                            : '18+ proposed'
                          : isHi
                            ? 'विद्यालय (6–12) / कॉलेज / मुक्त'
                            : 'School (6–12) / College / Open'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-gold-400">{isHi ? 'पास' : 'Pass'}</dt>
                      <dd className="text-right text-gold-300">{passLabel}</dd>
                    </div>
                  </dl>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-obsidian-600 pt-4">
                  {isEsportsHold ? (
                    <ButtonLink href={`/register?category=${ev.id}`} variant="secondary" className="w-full">
                      <ShieldAlert className="h-4 w-4 text-warning" strokeWidth={1.5} aria-hidden="true" />
                      {isHi ? 'अनुमति लंबित — रुचि दर्ज करें' : 'Permission pending — register interest'}
                    </ButtonLink>
                  ) : (
                    <>
                      <ButtonLink href={`/events/${ev.id}`} variant="secondary" className="flex-1">
                        {isHi ? 'नियम व विवरण' : 'Rules & details'}
                      </ButtonLink>
                      <ButtonLink href={`/register?category=${ev.id}`} variant="primary" className="flex-1">
                        {flags.paid_sales_enabled
                          ? isHi
                            ? 'पास चुनें'
                            : 'Select pass'
                          : isHi
                            ? 'रुचि दर्ज करें'
                            : 'Register interest'}
                      </ButtonLink>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
