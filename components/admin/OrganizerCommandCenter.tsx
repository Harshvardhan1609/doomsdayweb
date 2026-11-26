'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, ShieldAlert, Trash2 } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { formatInrFromPaise } from '@/lib/domain/tickets';
import type { EditionLifecycleStatus, LaunchGateRecord } from '@/lib/server/event-day-store';
import {
  approveLaunchGateAction,
  runContactRetentionPurgeAction,
  updateEditionGovernanceAction,
} from '@/lib/server/actions/event-day';

export interface OrganizerCommandCenterProps {
  canManageGovernance: boolean;
  permittedModulesCount: number;
  profilesCount: number;
  actuals: {
    interestLeadsCount: number;
    applicationsCount: number;
    appsByStage: Record<string, number>;
    verifiedRegistrationsCount: number;
    paidOrdersCount: number;
    waitlistCount: number;
    day24HeldOrUsed: number;
    day25HeldOrUsed: number;
    day24CheckedInInside: number;
    day25CheckedInInside: number;
    capturedRevenuePaise: number;
    refundedPaise: number;
    clearedSponsorCashPaise: number;
    stallAdvancesPaise: number;
    volunteerAssignedSlots: number;
    volunteerTargetSlots: number;
  };
  targets: {
    dailyPlacesTarget: number;
    dailyComplimentaryInsideTarget: number;
    sponsorshipTotalTargetPaise: number;
    sevenDecSponsorGatePaise: number;
    passReceiptsFullTargetPaise: number;
    sevenDecPassGatePaise: number;
    sevenDecStallGatePaise: number;
  };
  launchGates: LaunchGateRecord[];
  editionStatus: EditionLifecycleStatus;
  emergencyNoticeActive: boolean;
  emergencyNoticeText: string;
  isArchiveMode: boolean;
  lastRetentionPurgeAt: string | null;
}

export function OrganizerCommandCenter({
  canManageGovernance,
  permittedModulesCount,
  profilesCount,
  actuals,
  targets,
  launchGates,
  editionStatus,
  emergencyNoticeActive,
  emergencyNoticeText,
  isArchiveMode,
  lastRetentionPurgeAt,
}: OrganizerCommandCenterProps) {
  const router = useRouter();
  const [statusChoice, setStatusChoice] = useState<EditionLifecycleStatus>(editionStatus);
  const [emActive, setEmActive] = useState(emergencyNoticeActive);
  const [emText, setEmText] = useState(emergencyNoticeText);
  const [archive, setArchive] = useState(isArchiveMode);
  const [gateEvidenceMap, setGateEvidenceMap] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const netCapturedPaise = Math.max(0, actuals.capturedRevenuePaise - actuals.refundedPaise);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <StatusPill tone="proposed">ORGANIZER COMMAND CENTER · REAL DATABASE &amp; STORE COUNTERS</StatusPill>
          <h1 className="type-h1 mt-2">ADMIN OVERVIEW — ORGANIZER COMMAND CENTER</h1>
          <p className="type-small text-gold-400">
            Actuals derived strictly from operational rows; guide targets clearly labeled as planning targets.
          </p>
        </div>
        <StatusPill tone={editionStatus === 'registration_open' ? 'success' : 'warning'}>
          LIFECYCLE: {editionStatus.toUpperCase()}
        </StatusPill>
      </div>

      {feedback && (
        <div role="status" data-testid="command-center-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 1. Real Counters vs Guide Targets */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassPanel>
          <p className="text-xs text-gold-400">Day 1 / Day 2 Held + Paid</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {actuals.day24HeldOrUsed} / {actuals.day25HeldOrUsed}
          </p>
          <p className="mt-1 font-mono text-[11px] text-emerald-300">
            Target: {targets.dailyPlacesTarget}/day (50 comp inside) · Check-ins: {actuals.day24CheckedInInside}/{actuals.day25CheckedInInside}
          </p>
        </GlassPanel>

        <GlassPanel>
          <p className="text-xs text-gold-400">Net Captured Pass Revenue</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {formatInrFromPaise(netCapturedPaise)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-gold-400">
            Target: {formatInrFromPaise(targets.passReceiptsFullTargetPaise)} · Refunds: {formatInrFromPaise(actuals.refundedPaise)}
          </p>
        </GlassPanel>

        <GlassPanel>
          <p className="text-xs text-gold-400">Cleared Sponsors &amp; Stall Advances</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {formatInrFromPaise(actuals.clearedSponsorCashPaise + actuals.stallAdvancesPaise)}
          </p>
          <p className="mt-1 font-mono text-[11px] text-gold-400">
            Target Sponsorship: {formatInrFromPaise(targets.sponsorshipTotalTargetPaise)} · 7 Dec Gate: ₹3L + ₹1.40L + ₹50k
          </p>
        </GlassPanel>

        <GlassPanel>
          <p className="text-xs text-gold-400">Applications, Leads &amp; Volunteers</p>
          <p className="mt-1 text-2xl font-bold text-white tabular-nums">
            {actuals.applicationsCount} apps · {actuals.interestLeadsCount} leads
          </p>
          <p className="mt-1 font-mono text-[11px] text-gold-400">
            Volunteers filled: {actuals.volunteerAssignedSlots}/{actuals.volunteerTargetSlots} · Modules: {permittedModulesCount} · Users: {profilesCount}
          </p>
        </GlassPanel>
      </div>

      {/* 2. Launch Gates Tracker */}
      <GlassPanel className="space-y-3" data-testid="launch-gates-tracker">
        <h2 className="type-h3 text-gold-300">Launch Gates &amp; Director Approval Evidence</h2>
        <div className="space-y-2">
          {launchGates.map((g) => (
            <div
              key={g.slug}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
            >
              <div className="max-w-xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-white">{g.name}</span>
                  <StatusPill tone={g.status === 'approved' ? 'success' : g.status === 'failed' ? 'danger' : 'warning'}>
                    {g.status}
                  </StatusPill>
                </div>
                <p className="text-gold-400">
                  Target: {g.targetSummary} {g.evidence ? `· Evidence: ${g.evidence}` : ''}
                </p>
              </div>

              {canManageGovernance && (
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    aria-label={`Evidence for ${g.slug}`}
                    placeholder="Evidence link / sign-off ref"
                    value={gateEvidenceMap[g.slug] ?? g.evidence ?? ''}
                    onChange={(e) =>
                      setGateEvidenceMap((prev) => ({ ...prev, [g.slug]: e.target.value }))
                    }
                    className="min-h-[36px] w-48 text-xs"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="min-h-[36px] px-2.5 text-[11px]"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        const res = await approveLaunchGateAction({
                          slug: g.slug,
                          status: 'approved',
                          evidence: gateEvidenceMap[g.slug] ?? g.evidence ?? 'Director evidence verified',
                        });
                        setFeedback(res.message);
                        router.refresh();
                      })
                    }
                  >
                    <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                    Approve Gate
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* 3. Edition Status, Emergency Notice & 30-Day Retention */}
      {canManageGovernance && (
        <GlassPanel className="space-y-4">
          <div className="flex items-center gap-2 text-sin-red-500">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
            <h2 className="type-h3 text-gold-300">Edition Lifecycle, Plain Emergency Notice &amp; Archive Retention</h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ed-lifecycle" className="mb-1 block text-xs text-gold-300">Edition Status (notifies buyers on pause/postpone/cancel)</label>
              <select
                id="ed-lifecycle"
                value={statusChoice}
                onChange={(e) => setStatusChoice(e.target.value as EditionLifecycleStatus)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                {(['draft', 'interest_open', 'registration_open', 'paused', 'sold_out', 'postponed', 'cancelled', 'completed'] as EditionLifecycleStatus[]).map(
                  (st) => (
                    <option key={st} value={st}>{st}</option>
                  ),
                )}
              </select>
            </div>

            <div className="flex flex-col justify-end gap-2 text-xs text-gold-300">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={emActive} onChange={(e) => setEmActive(e.target.checked)} className="h-4 w-4 accent-sin-red-500" />
                <span>Activate Plain Emergency Banner (bypasses animation, zero private details)</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={archive} onChange={(e) => setArchive(e.target.checked)} className="h-4 w-4 accent-emerald-500" />
                <span>Post-Event Archive Mode (enables 30-day PII contact export retention purge)</span>
              </label>
            </div>
          </div>

          <Input
            aria-label="Plain factual emergency notice text"
            placeholder="Plain factual notice (e.g. Gate 2 closed due to maintenance; use Gate 1 & Accessibility Lane)"
            value={emText}
            onChange={(e) => setEmText(e.target.value)}
          />

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await updateEditionGovernanceAction({
                    nextStatus: statusChoice,
                    emergencyActive: emActive,
                    emergencyText: emText,
                    archiveMode: archive,
                  });
                  setFeedback(res.message);
                  router.refresh();
                })
              }
            >
              <AlertTriangle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Save Lifecycle &amp; Emergency Banner
            </Button>

            <Button
              type="button"
              variant="destructive"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  const res = await runContactRetentionPurgeAction();
                  setFeedback(res.message);
                  router.refresh();
                })
              }
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Run 30-Day Contact Export Purge ({lastRetentionPurgeAt ? 'Last ran' : 'Never run'})
            </Button>
          </div>
        </GlassPanel>
      )}
    </div>
  );
}
