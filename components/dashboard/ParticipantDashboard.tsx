import { CheckCircle2, ShieldAlert, UserCheck } from 'lucide-react';
import type { PassId } from '@/lib/config/passes';
import type {
  AuthenticatedActor,
  ParticipantDashboardData,
  RegistrationApplicationRecord,
} from '@/lib/domain/types';
import { formatIST } from '@/lib/config/time';
import { ButtonLink, EmptyState, GlassPanel, StatusPill, Tabs } from '@/components/ui';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';
import { PassTicketCard } from '@/components/tickets/PassTicketCard';
import { OfflineSyncBanner } from '@/components/tickets/OfflineSyncBanner';
import { ParticipantTicketActions } from '@/components/tickets/ParticipantTicketActions';
import {
  VolunteerApplicantPanel,
  type VolunteerApplicantSummary,
} from '@/components/ops/VolunteerApplicantPanel';

export interface DashboardIssuedTicket {
  id: string;
  orderId: string | null;
  passTypeId: PassId;
  passTitleEn: string;
  passTitleHi: string;
  pricePaidPaise: number;
  holderName: string;
  ticketCode: string;
  validityDates: string[];
  bookedEventTitles: string[];
  qrSvg: string;
  status: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
}

export interface DashboardCopy {
  title: string;
  tabs: {
    overview: string;
    tickets: string;
    team: string;
    itinerary: string;
    submissions: string;
    support: string;
  };
  emptyTickets: string;
  emptyTeam: string;
  emptyItinerary: string;
  emptySubmissions: string;
  emptySupport: string;
}

export function ParticipantDashboard({
  actor,
  data,
  registrationContext,
  issuedTickets = [],
  volunteerSummary = null,
  copy,
}: {
  actor: AuthenticatedActor;
  data: ParticipantDashboardData;
  registrationContext?: {
    ownApplications: RegistrationApplicationRecord[];
    captainDelegations: RegistrationApplicationRecord[];
    facultyScoped: RegistrationApplicationRecord[];
    paidSalesEnabled: boolean;
    esportsSalesEnabled: boolean;
  };
  issuedTickets?: DashboardIssuedTicket[];
  volunteerSummary?: VolunteerApplicantSummary | null;
  copy: DashboardCopy;
}) {
  const ownApps = registrationContext?.ownApplications ?? [];
  const captainDelegations = registrationContext?.captainDelegations ?? [];
  const facultyScoped = registrationContext?.facultyScoped ?? [];
  const paidSalesEnabled = registrationContext?.paidSalesEnabled ?? false;
  return (
    <div className="protocol-container space-y-6 py-10">
      <CapabilitySwitcher roles={actor.roles} currentPath="/dashboard" />

      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-obsidian-600 pb-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill tone={actor.onboardingCompletedAt ? 'success' : 'warning'}>
              {actor.onboardingCompletedAt ? 'PROFILE COMPLETE' : 'ONBOARDING INCOMPLETE'}
            </StatusPill>
            {actor.accountTypes.map((type) => (
              <StatusPill key={type} tone="neutral">
                {type}
              </StatusPill>
            ))}
          </div>
          <h1 className="type-h1">{copy.title}</h1>
          <p className="type-small text-gold-400">
            {actor.fullName || actor.email} · {actor.email}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/onboarding" variant="secondary">
            Edit profile
          </ButtonLink>
          <ButtonLink href="/account" variant="ghost">
            Account &amp; privacy
          </ButtonLink>
        </div>
      </header>

      {actor.under18Flagged && (
        <div
          role="note"
          className="flex items-start gap-3 rounded-[4px] border border-warning/60 bg-obsidian-950 p-4"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={1.5} aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-warning">
              Under-18 Guardian Consent &amp; Faculty Escort Flag Active
            </p>
            <p className="text-[13px] text-gold-300">
              Guardian consent verification and adult faculty escort linking (1:15 ratio) will be required before ticket issuance.
            </p>
          </div>
        </div>
      )}

      <Tabs
        ariaLabel="Participant command center sections"
        items={[
          {
            id: 'overview',
            label: copy.tabs.overview,
            content: (
              <div className="space-y-4">
                <GlassPanel className="space-y-4">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-5 w-5 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
                    <h2 className="type-h3 text-gold-300">Status Timeline</h2>
                  </div>

                  <ol className="space-y-3 border-l border-obsidian-600 pl-4 text-[14px]">
                    <li>
                      <p className="font-medium text-white">1. Account verified</p>
                      <p className="text-gold-400">{actor.email}</p>
                    </li>
                    <li>
                      <p className="font-medium text-white">2. Onboarding profile</p>
                      <p className="text-gold-400">
                        {actor.onboardingCompletedAt
                          ? `Completed (${formatIST(actor.onboardingCompletedAt, 'datetime')})`
                          : 'Pending completion'}
                      </p>
                    </li>
                    <li>
                      <p className="font-medium text-white">3. Registration applications</p>
                      {ownApps.length > 0 ? (
                        <div className="mt-2 space-y-2">
                          {ownApps.map((app) => (
                            <div
                              key={app.id}
                              className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3 text-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-white uppercase">
                                  {app.passTypeId} · {app.flowType} · v{app.draftVersion}
                                </span>
                                <StatusPill tone={app.status === 'held' ? 'success' : 'proposed'}>
                                  {app.status === 'held' && !paidSalesEnabled
                                    ? 'Approved — payment opens after launch approval'
                                    : app.status}
                                </StatusPill>
                              </div>
                              <p className="mt-1 text-gold-400">
                                Server total: ₹{Math.round(app.computedTotalPaise / 100).toLocaleString('en-IN')} · Dates:{' '}
                                {app.chosenDates.join(', ')}
                              </p>
                              {app.status === 'held' && paidSalesEnabled && (
                                <div className="mt-2">
                                  <ButtonLink href={`/checkout/${app.id}`} variant="primary">
                                    Proceed to Hosted Checkout
                                  </ButtonLink>
                                </div>
                              )}
                              {app.reviewNotes && (
                                <p className="mt-1 text-gold-300">Reviewer note: {app.reviewNotes}</p>
                              )}
                              {app.missingItems.length > 0 && (
                                <ul className="mt-2 space-y-1 text-warning">
                                  {app.missingItems.map((m) => (
                                    <li key={m}>• Missing: {m}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-gold-400">
                          {data.applications.length > 0
                            ? `${data.applications.length} application(s) on file`
                            : 'No applications submitted yet — create or resume a draft on /register.'}
                        </p>
                      )}
                    </li>
                  </ol>
                  <div className="pt-2">
                    <ButtonLink href="/register?flow=application" variant="primary">
                      {ownApps.length > 0 ? 'Resume / Edit Application' : 'Start Pass Application'}
                    </ButtonLink>
                  </div>
                </GlassPanel>

                {volunteerSummary && <VolunteerApplicantPanel volunteer={volunteerSummary} />}

                {facultyScoped.length > 0 && (
                  <GlassPanel className="space-y-3">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                      <h2 className="type-h3 text-gold-300">Faculty Escort Summary (1:15 Minor Policy)</h2>
                    </div>
                    {facultyScoped.map((del) => {
                      const minors = del.delegationMembers.filter((m) => !m.is18Plus).length;
                      const consented = del.delegationMembers.filter(
                        (m) => m.guardianConsentStatus !== 'missing',
                      ).length;
                      return (
                        <div
                          key={del.id}
                          className="rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3 text-xs text-gold-400"
                        >
                          <div className="font-semibold text-white">
                            {del.institutionName || del.delegationCode} · {del.delegationMembers.length} delegates
                          </div>
                          <div className="mt-1">
                            Under-18 count: {minors} · Consent records complete: {consented}/{del.delegationMembers.length} · Days:{' '}
                            {del.chosenDates.join(' & ')}
                          </div>
                        </div>
                      );
                    })}
                  </GlassPanel>
                )}
              </div>
            ),
          },
          {
            id: 'tickets',
            label: copy.tabs.tickets,
            content: (
              <div className="space-y-4">
                <OfflineSyncBanner userId={actor.id} />

                {issuedTickets.length === 0 && data.tickets.length === 0 ? (
                  <EmptyState
                    title={copy.emptyTickets}
                    description="Your individual named QR pass will appear here once eligibility review and verified payment are completed."
                  />
                ) : issuedTickets.length > 0 ? (
                  <div className="space-y-6">
                    {issuedTickets.map((ticket) => (
                      <div key={ticket.id} className="space-y-3">
                        <PassTicketCard ticket={ticket} />
                        <ParticipantTicketActions
                          ticketId={ticket.id}
                          orderId={ticket.orderId}
                          currentPassTypeId={ticket.passTypeId}
                          status={ticket.status}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <GlassPanel className="space-y-3">
                    {data.tickets.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3"
                      >
                        <span className="font-mono text-[13px] text-gold-300">{t.ticket_code}</span>
                        <StatusPill tone="success">{t.status}</StatusPill>
                      </div>
                    ))}
                  </GlassPanel>
                )}
              </div>
            ),
          },
          {
            id: 'team',
            label: copy.tabs.team,
            content:
              captainDelegations.length > 0 ? (
                <GlassPanel className="space-y-4">
                  {captainDelegations.map((del) => (
                    <div
                      key={del.id}
                      className="space-y-2 rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-4 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-gold-300">
                          {del.delegationCode} · {del.institutionName || 'Delegation'}
                        </span>
                        <StatusPill tone="proposed">{del.status}</StatusPill>
                      </div>
                      <p className="text-gold-400">
                        Members: {del.delegationMembers.length} (min 5 for institutional rate) · Total: ₹
                        {Math.round(del.computedTotalPaise / 100).toLocaleString('en-IN')}
                      </p>
                      <ul className="space-y-1 border-t border-obsidian-700 pt-2">
                        {del.delegationMembers.map((m) => (
                          <li key={m.id} className="flex justify-between text-white">
                            <span>
                              {m.fullName} ({m.email})
                            </span>
                            <span className="text-gold-400">
                              {m.passTypeId} · {m.memberStatus} · consent:{' '}
                              {m.guardianConsentStatus !== 'missing' ? 'verified/provided' : 'missing'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </GlassPanel>
              ) : data.delegations.length === 0 ? (
                <EmptyState
                  title={copy.emptyTeam}
                  description="Institution captains and team rosters (minimum 5 unique students for institutional passes) appear here."
                />
              ) : (
                <GlassPanel className="space-y-3">
                  {data.delegations.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3"
                    >
                      <span className="font-mono text-[13px] text-gold-300">{d.delegation_code}</span>
                      <StatusPill tone="proposed">{d.status}</StatusPill>
                    </div>
                  ))}
                </GlassPanel>
              ),
          },
          {
            id: 'itinerary',
            label: copy.tabs.itinerary,
            content: (
              <GlassPanel className="space-y-3">
                <p className="text-sm text-gold-400">
                  Manage your personal schedule, buffer checks, and download calendar entries in IST (`Asia/Kolkata`).
                </p>
                <div className="flex flex-wrap gap-3">
                  <ButtonLink href="/schedule" variant="secondary">
                    Open Full Timetable
                  </ButtonLink>
                  <a
                    href="/api/schedule/ics"
                    className="inline-flex min-h-[44px] items-center rounded-[2px] border border-gold-500/40 px-4 text-xs font-medium text-gold-300 hover:text-white"
                  >
                    Export IST Calendar (.ics)
                  </a>
                </div>
              </GlassPanel>
            ),
          },
          {
            id: 'submissions',
            label: copy.tabs.submissions,
            content: (
              <EmptyState
                title={copy.emptySubmissions}
                description="Audition videos and competition deliverables will be tracked here for active entries."
              />
            ),
          },
          {
            id: 'support',
            label: copy.tabs.support,
            content: (
              <EmptyState
                title={copy.emptySupport}
                description="Need help with eligibility, accessibility, or transfers? Contact the organising desk."
                action={
                  <ButtonLink href="/contact" variant="secondary">
                    Contact support
                  </ButtonLink>
                }
              />
            ),
          },
        ]}
      />
    </div>
  );
}
