import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getLocale } from 'next-intl/server';
import { ArrowLeft, Calendar, Clock, ShieldAlert } from 'lucide-react';
import { ZONES } from '@/lib/config/zones';
import { formatIST } from '@/lib/config/time';
import {
  getActiveFeatureFlags,
  getAllSessionsData,
  getEventBySlug,
} from '@/lib/server/data/public';
import { ButtonLink, GlassPanel, StatusPill, ZoneBadge } from '@/components/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ev = await getEventBySlug(slug);
  if (!ev) return { title: 'Event Not Found | SINVERSE DOOMSDAY' };
  return {
    title: `${ev.title} | SINVERSE DOOMSDAY — THE LAST PROTOCOL`,
    description: ev.summary,
    alternates: { canonical: `/events/${ev.id}` },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [ev, sessions, flags, localeRaw] = await Promise.all([
    getEventBySlug(slug),
    getAllSessionsData(),
    getActiveFeatureFlags(),
    getLocale(),
  ]);

  if (!ev) notFound();

  const locale = localeRaw === 'hi' ? 'hi' : 'en';
  const isHi = locale === 'hi';
  const zone = ZONES[ev.zoneId];
  const eventSessions = sessions.filter((s) => s.eventId === ev.id);
  const isEsportsHold = (ev.id === 'bgmi' || ev.id === 'valorant') && !flags.esports_sales_enabled;

  return (
    <div className="protocol-container space-y-8 py-12">
      <div>
        <ButtonLink href="/events" variant="ghost">
          <ArrowLeft className="h-4 w-4 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
          {isHi ? 'सभी इवेंट्स' : 'Back to events'}
        </ButtonLink>
      </div>

      <header className="space-y-4 border-b border-obsidian-600 pb-6">
        <div className="flex flex-wrap items-center gap-3">
          <ZoneBadge zone={zone} franchiseNamesEnabled={flags.franchise_names_enabled} locale={locale} />
          <StatusPill tone={isEsportsHold ? 'warning' : 'proposed'}>
            {isEsportsHold ? 'Permission pending' : 'Rules v1 · Proposed'}
          </StatusPill>
        </div>
        <h1 className="type-h1">{isHi ? ev.titleHi : ev.title}</h1>
        <p className="type-body max-w-3xl text-gold-300">{isHi ? ev.summaryHi : ev.summary}</p>
      </header>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <GlassPanel className="space-y-3">
            <h2 className="type-h3 text-gold-300">
              {isHi ? 'नियम, पात्रता और उपकरण (प्रस्तावित)' : 'Rules, Eligibility & Tools (Proposed)'}
            </h2>
            <p className="type-body text-white">{isHi ? ev.rulesHi : ev.rulesEn}</p>
            <dl className="grid gap-4 border-t border-obsidian-600 pt-4 sm:grid-cols-2">
              <div>
                <dt className="type-micro text-gold-400">{isHi ? 'स्वीकृत उपकरण' : 'Allowed tools'}</dt>
                <dd className="mt-1 text-[14px] text-white">{ev.allowedTools}</dd>
              </div>
              <div>
                <dt className="type-micro text-gold-400">{isHi ? 'सामग्री / सेटअप' : 'Equipment'}</dt>
                <dd className="mt-1 text-[14px] text-white">{ev.equipmentNotes}</dd>
              </div>
            </dl>
          </GlassPanel>

          {/* Schedule with reporting & movement buffers */}
          <GlassPanel className="space-y-4">
            <h2 className="type-h3 text-gold-300">
              {isHi ? 'कार्यक्रम और बफ़र समय (IST)' : 'Schedule Windows & Buffers (IST)'}
            </h2>
            {eventSessions.length === 0 ? (
              <p className="type-small text-gold-400">Runs during general festival hours (10:00–18:30 IST).</p>
            ) : (
              <ul className="space-y-3">
                {eventSessions.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-white">{isHi ? s.titleHi : s.title}</span>
                      {s.isPotentialFinal && <StatusPill tone="warning">Potential final window</StatusPill>}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 font-mono text-[12px] text-gold-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                        {formatIST(s.startsAtIso, 'datetime', locale)} → {formatIST(s.endsAtIso, 'time', locale)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
                        Report {s.reportingBufferMinutes}m early · {s.movementBufferMinutes}m room buffer
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-gold-400">
                      Room: {isHi ? s.roomNameHi : s.roomName}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </GlassPanel>

          {/* Rubric */}
          {ev.rubric.length > 0 && (
            <GlassPanel className="space-y-3">
              <h2 className="type-h3 text-gold-300">
                {isHi ? 'मूल्यांकन मानदंड (100 अंक)' : 'Scoring Rubric (100 points)'}
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                {ev.rubric.map((r) => (
                  <div
                    key={r.key}
                    className="flex items-center justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-3 py-2"
                  >
                    <span className="text-[14px] text-white">{isHi ? r.labelHi : r.label}</span>
                    <span className="font-mono text-[13px] font-semibold text-emerald-400">
                      {r.weight}%
                    </span>
                  </div>
                ))}
              </div>
              <p className="type-small text-gold-400">
                Three independent judges per category; institutional mentors recuse from scoring their own teams; 30-minute procedural appeal window.
              </p>
            </GlassPanel>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 lg:col-span-4">
          <GlassPanel ornate className="space-y-4">
            <h2 className="type-h3 text-gold-300">{isHi ? 'मुख्य विवरण' : 'Key Facts'}</h2>
            <dl className="space-y-2 text-[14px]">
              <div className="flex justify-between gap-2">
                <dt className="text-gold-400">Prize pool</dt>
                <dd className="font-semibold text-white">
                  {ev.prizeConfirmed && ev.prizePoolPaise ? `₹${ev.prizePoolPaise / 100}` : 'To be announced'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gold-400">Capacity</dt>
                <dd className="font-mono text-white">
                  {ev.capTotal !== null ? `${ev.capTotal - ev.committedCount} / ${ev.capTotal}` : 'Pass capacity'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gold-400">Audition deadline</dt>
                <dd className="text-white">{ev.requiresAudition ? '10 Dec 2026' : 'Not required'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gold-400">Booking close</dt>
                <dd className="text-white">18 Dec 2026</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-gold-400">Roster lock</dt>
                <dd className="text-white">20 Dec 2026 18:00 IST</dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-obsidian-600 pt-4">
              {isEsportsHold ? (
                <ButtonLink href={`/register?category=${ev.id}`} variant="secondary" className="w-full">
                  <ShieldAlert className="h-4 w-4 text-warning" strokeWidth={1.5} aria-hidden="true" />
                  Permission pending — register interest
                </ButtonLink>
              ) : (
                <ButtonLink href={`/register?category=${ev.id}`} variant="primary" className="w-full">
                  Register interest
                </ButtonLink>
              )}
              <ButtonLink href="/faq" variant="ghost" className="w-full">
                Read FAQ
              </ButtonLink>
              <ButtonLink href="/contact" variant="ghost" className="w-full">
                Contact support
              </ButtonLink>
            </div>
          </GlassPanel>
        </aside>
      </div>
    </div>
  );
}
