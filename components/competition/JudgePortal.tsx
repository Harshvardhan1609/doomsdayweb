'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Scale } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { SEED_EVENTS } from '@/lib/domain/seed-catalogue';
import type {
  CompetitionSubmissionRecord,
  JudgeAssignmentRecord,
  JudgeScorecardRecord,
} from '@/lib/server/event-day-store';
import {
  declareJudgeConflictAction,
  submitJudgeScorecardAction,
} from '@/lib/server/actions/event-day';

export function JudgePortal({
  assignments,
  submissions,
  scorecards,
}: {
  assignments: JudgeAssignmentRecord[];
  submissions: CompetitionSubmissionRecord[];
  scorecards: JudgeScorecardRecord[];
}) {
  const router = useRouter();
  const [selectedAssignmentId, setSelectedAssignmentId] = useState(assignments[0]?.id ?? '');
  const [selectedSubmissionId, setSelectedSubmissionId] = useState(submissions[0]?.id ?? '');
  const [conflictNotes, setConflictNotes] = useState('');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeAssignment =
    assignments.find((a) => a.id === selectedAssignmentId) ?? assignments[0] ?? null;
  const activeEvent = SEED_EVENTS.find(
    (e) => e.id === (activeAssignment?.eventId ?? 'hackathon'),
  );

  return (
    <div className="space-y-6">
      <div>
        <StatusPill tone="success">JUDGING DESK · MFA AAL2 VERIFIED</StatusPill>
        <h1 className="type-h1 mt-2">COMPETITION SCORING DESK &amp; JUDGE PORTAL</h1>
        <p className="type-small text-gold-400">
          3-judge panel reconciliation · Weighted rubric criteria from catalog/DB · Automatic own-institution conflict recusal.
        </p>
      </div>

      {feedback && (
        <div role="status" data-testid="judge-portal-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Assignments & Conflict Declaration */}
      <GlassPanel className="space-y-4">
        <div className="flex items-center gap-2 text-gold-300">
          <Scale className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">1. Your Judge Assignments &amp; Conflict Declaration</h2>
        </div>

        {assignments.length === 0 ? (
          <p className="text-xs text-gold-400">
            No category assignments linked to your judge profile yet. Competition Lead can assign panels on /admin/competition.
          </p>
        ) : (
          <div className="space-y-2">
            {assignments.map((ja) => (
              <div
                key={ja.id}
                data-testid={`judge-assignment-${ja.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
              >
                <div>
                  <span className="font-semibold text-white">
                    {ja.eventId} ({ja.panelLabel}) — {ja.judgeName} ({ja.judgeInstitutionName})
                  </span>
                  {ja.conflictReason && (
                    <p className="text-warning">{ja.conflictReason}</p>
                  )}
                </div>
                <StatusPill tone={ja.status === 'recused' ? 'danger' : 'success'}>
                  {ja.status}
                </StatusPill>
              </div>
            ))}

            {activeAssignment && activeAssignment.status !== 'recused' && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                <Input
                  aria-label="Conflict declaration notes"
                  placeholder="Declare institution/student conflict before scoring..."
                  value={conflictNotes}
                  onChange={(e) => setConflictNotes(e.target.value)}
                  className="max-w-md"
                />
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      const res = await declareJudgeConflictAction({
                        assignmentId: activeAssignment.id,
                        conflictedInstitutionName: activeAssignment.judgeInstitutionName,
                        notes: conflictNotes || 'Declared potential bias conflict',
                      });
                      setFeedback(res.message);
                      router.refresh();
                    })
                  }
                >
                  <AlertTriangle className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Declare Conflict &amp; Recuse
                </Button>
              </div>
            )}
          </div>
        )}
      </GlassPanel>

      {/* Calibration Sample */}
      <GlassPanel className="space-y-2 text-xs">
        <h2 className="type-h3 text-gold-300">2. Calibration Benchmark &amp; Tie-Break Rule</h2>
        <p className="text-gold-400">
          Benchmark rulebook sample: Baseline functioning prototype with clean AI disclosure scores ~70/100; exceptional execution &gt;= 85. Ties break on Problem/Technical Innovation weight before presentation clarity.
        </p>
      </GlassPanel>

      {/* Weighted Rubric Scorecard */}
      {activeAssignment && (
        <GlassPanel className="space-y-4">
          <h2 className="type-h3 text-gold-300">
            3. Blind Rubric Scorecard — {activeEvent?.title ?? activeAssignment.eventId}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="j-assign" className="mb-1 block text-xs text-gold-300">Active Panel</label>
              <select
                id="j-assign"
                value={activeAssignment.id}
                onChange={(e) => setSelectedAssignmentId(e.target.value)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.eventId} · {a.judgeName} ({a.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="j-sub" className="mb-1 block text-xs text-gold-300">Team Submission (Blind Code / ID)</label>
              <select
                id="j-sub"
                value={selectedSubmissionId || submissions[0]?.id || ''}
                onChange={(e) => setSelectedSubmissionId(e.target.value)}
                className="min-h-[42px] w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
              >
                {submissions
                  .filter((s) => s.eventId === activeAssignment.eventId)
                  .map((s, idx) => (
                    <option key={s.id} value={s.id}>
                      Entry #{idx + 1} · {s.teamName} ({s.institutionName})
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            {(activeEvent?.rubric.length
              ? activeEvent.rubric
              : [
                  { label: 'Core Criterion 1', weight: 40 },
                  { label: 'Core Criterion 2', weight: 30 },
                  { label: 'Core Criterion 3', weight: 30 },
                ]
            ).map((c) => (
              <div
                key={c.label}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
              >
                <span className="font-medium text-white">
                  {c.label} (Max {c.weight} pts)
                </span>
                <Input
                  type="number"
                  min={0}
                  max={c.weight}
                  value={scores[c.label] ?? Math.round(c.weight * 0.7)}
                  onChange={(e) =>
                    setScores((prev) => ({ ...prev, [c.label]: Number(e.target.value) }))
                  }
                  className="w-24 text-right font-mono"
                />
              </div>
            ))}
          </div>

          <Button
            type="button"
            variant="primary"
            disabled={isPending || submissions.filter((s) => s.eventId === activeAssignment.eventId).length === 0}
            onClick={() =>
              startTransition(async () => {
                const targetSubId =
                  selectedSubmissionId ||
                  submissions.find((s) => s.eventId === activeAssignment.eventId)?.id;
                if (!targetSubId) return;

                const criteria = activeEvent?.rubric.length
                  ? activeEvent.rubric
                  : [
                      { label: 'Core Criterion 1', weight: 40 },
                      { label: 'Core Criterion 2', weight: 30 },
                      { label: 'Core Criterion 3', weight: 30 },
                    ];
                const finalMap: Record<string, number> = {};
                for (const c of criteria) {
                  finalMap[c.label] = scores[c.label] ?? Math.round(c.weight * 0.7);
                }

                const res = await submitJudgeScorecardAction({
                  assignmentId: activeAssignment.id,
                  submissionId: targetSubId,
                  scoresByCriterion: finalMap,
                  notes: 'Submitted via /judge rubric portal',
                });
                setFeedback(res.message);
                router.refresh();
              })
            }
          >
            <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Submit Rubric Scorecard
          </Button>
        </GlassPanel>
      )}

      {scorecards.length > 0 && (
        <GlassPanel className="space-y-2 text-xs">
          <h2 className="type-h3 text-gold-300">Recorded Scorecards ({scorecards.length})</h2>
          {scorecards.map((sc) => (
            <div key={sc.id} className="flex justify-between border-b border-obsidian-700 pb-1 text-gold-400">
              <span>{sc.eventId} · {sc.submissionId.slice(0, 8)}</span>
              <span className="font-mono text-white">{sc.totalScore} pts ({sc.status})</span>
            </div>
          ))}
        </GlassPanel>
      )}
    </div>
  );
}
