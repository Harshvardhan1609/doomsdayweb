import { ShieldAlert, UserCheck } from 'lucide-react';
import type { AuthenticatedActor, ParticipantDashboardData } from '@/lib/domain/types';
import { formatIST } from '@/lib/config/time';
import { ButtonLink, EmptyState, GlassPanel, StatusPill, Tabs } from '@/components/ui';
import { CapabilitySwitcher } from '@/components/layout/CapabilitySwitcher';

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
  copy,
}: {
  actor: AuthenticatedActor;
  data: ParticipantDashboardData;
  copy: DashboardCopy;
}) {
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
                      <p className="text-gold-400">
                        {data.applications.length > 0
                          ? `${data.applications.length} application(s) on file`
                          : 'No applications submitted yet — paid sales open after edition approval.'}
                      </p>
                    </li>
                  </ol>
                </GlassPanel>
              </div>
            ),
          },
          {
            id: 'tickets',
            label: copy.tabs.tickets,
            content:
              data.tickets.length === 0 ? (
                <EmptyState
                  title={copy.emptyTickets}
                  description="Your individual named QR pass will appear here once eligibility review and verified payment are completed."
                />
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
              ),
          },
          {
            id: 'team',
            label: copy.tabs.team,
            content:
              data.delegations.length === 0 ? (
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
              <EmptyState
                title={copy.emptyItinerary}
                description="Save sessions from the proposed schedule once published to build your personal IST timetable."
              />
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
