'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Map, Scale, Send, Trophy } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { SEED_EVENTS } from '@/lib/domain/seed-catalogue';
import type {
  CompetitionSubmissionRecord,
  JudgeAssignmentRecord,
  JudgeScorecardRecord,
  ProceduralAppealRecord,
  SignedOffResultRecord,
  StoryPanelState,
} from '@/lib/server/event-day-store';
import {
  assignJudgeAction,
  fileAppealAction,
  resolveAppealAction,
  signOffCompetitionResultAction,
  submitHackathonEntryAction,
  updateStoryPanelAction,
} from '@/lib/server/actions/event-day';

export function CompetitionAndStoryManager({
  submissions,
  judgeAssignments,
  scorecards,
  appeals,
  results,
  storyPanels,
}: {
  submissions: CompetitionSubmissionRecord[];
  judgeAssignments: JudgeAssignmentRecord[];
  scorecards: JudgeScorecardRecord[];
  appeals: ProceduralAppealRecord[];
  results: SignedOffResultRecord[];
  storyPanels: StoryPanelState[];
}) {
  const router = useRouter();
  const [teamName, setTeamName] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [judgeName, setJudgeName] = useState('');
  const [judgeInst, setJudgeInst] = useState('');
  const [resultEventId, setResultEventId] = useState('hackathon');
  const [resultDivId, setResultDivId] = useState<'school' | 'college' | 'open'>('college');
  const [resultRank, setResultRank] = useState('1');
  const [resultScore, setResultScore] = useState('92');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="type-h1">Competition Ops, Judging Sign-Off &amp; Story Layer</h1>
        <p className="type-small text-gold-400">
          VALORANT online quarters 19 Dec (reserve 20 Dec) · BGMI lobby scoring (Organiser Proposal) · Hackathon closes 25 Dec 13:00 IST.
        </p>
      </div>

      {feedback && (
        <div role="status" data-testid="comp-ops-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 1. Desk Submission & Day-1 Snapshot Logger */}
      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2 text-gold-300">
          <Send className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">Competition Deliverable / Desk Network-Failure Logger</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Input placeholder="Team name *" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
          <Input placeholder="Institution name *" value={institutionName} onChange={(e) => setInstitutionName(e.target.value)} />
          <Button
            type="button"
            variant="secondary"
            disabled={isPending || !teamName || !institutionName}
            onClick={() =>
              startTransition(async () => {
                const res = await submitHackathonEntryAction({
                  eventId: 'hackathon',
                  teamName,
                  institutionName,
                  repoOrArchiveUrl: 'https://github.com/sinverse/sample-entry',
                  readmeUrl: 'https://github.com/sinverse/sample-entry#readme',
                  slidesUrl: 'https://sinverse.in/slides-3',
                  aiToolDisclosure: 'Declared LLM coding assistant usage cleanly',
                  attributionNotes: 'Original team implementation',
                  isDay1Snapshot: true,
                  deskLoggedOffline: true,
                });
                setFeedback(res.message);
                router.refresh();
              })
            }
          >
            Log Hackathon Submission ({submissions.length})
          </Button>
        </div>
      </GlassPanel>

      {/* 2. Judge Panel Assignment & Reconciliation */}
      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2 text-gold-300">
          <Scale className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">Judge Assignment &amp; Score Sign-Off ({scorecards.length} scorecards)</h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <Input placeholder="Judge name" value={judgeName} onChange={(e) => setJudgeName(e.target.value)} />
          <Input placeholder="Judge home institution (for recusal check)" value={judgeInst} onChange={(e) => setJudgeInst(e.target.value)} />
          <Button
            type="button"
            variant="secondary"
            disabled={isPending || !judgeName}
            onClick={() =>
              startTransition(async () => {
                await assignJudgeAction({
                  eventId: 'hackathon',
                  judgeProfileId: `judge-${Date.now()}`,
                  judgeName,
                  judgeInstitutionName: judgeInst || 'Independent Panel',
                });
                setFeedback(`Assigned judge ${judgeName} to Hackathon panel (${judgeAssignments.length + 1} total).`);
                router.refresh();
              })
            }
          >
            Assign Judge to Hackathon
          </Button>
        </div>

        <div className="grid gap-3 border-t border-obsidian-700 pt-3 sm:grid-cols-5">
          <select
            aria-label="Event for sign-off"
            value={resultEventId}
            onChange={(e) => setResultEventId(e.target.value)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            {SEED_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
          <select
            aria-label="Division"
            value={resultDivId}
            onChange={(e) => setResultDivId(e.target.value as 'school' | 'college' | 'open')}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            <option value="school">School</option>
            <option value="college">College</option>
            <option value="open">Open</option>
          </select>
          <Input aria-label="Rank" type="number" min={1} max={3} value={resultRank} onChange={(e) => setResultRank(e.target.value)} placeholder="Rank 1-3" />
          <Input aria-label="Final Score" type="number" value={resultScore} onChange={(e) => setResultScore(e.target.value)} placeholder="Score" />
          <Button
            type="button"
            variant="primary"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                await signOffCompetitionResultAction({
                  eventId: resultEventId,
                  divisionId: resultDivId,
                  teamName: teamName || 'Verified Team',
                  participantDisplayName: teamName || 'Verified Team',
                  institutionId: (institutionName || 'inst-default').toLowerCase().replaceAll(/\s+/g, '-'),
                  institutionName: institutionName || 'MBM University Jodhpur',
                  rank: Number(resultRank) || 1,
                  finalScore: Number(resultScore) || 90,
                  consentPublished: true,
                  isDelayed: false,
                });
                setFeedback(`Signed off Rank #${resultRank} for ${resultEventId} & locked scorecards (${results.length + 1} signed results).`);
                router.refresh();
              })
            }
          >
            <Trophy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Sign Off Result
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-obsidian-700 pt-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() =>
              startTransition(async () => {
                await fileAppealAction({
                  eventId: 'hackathon',
                  teamName: teamName || 'Sample Team',
                  reason: '30-minute procedural review request on network snapshot timing',
                });
                setFeedback('Filed 30-minute procedural appeal.');
                router.refresh();
              })
            }
          >
            Log Sample 30m Appeal ({appeals.length})
          </Button>
          {appeals
            .filter((a) => a.status === 'submitted')
            .map((a) => (
              <Button
                key={a.id}
                type="button"
                variant="secondary"
                onClick={() =>
                  startTransition(async () => {
                    const res = await resolveAppealAction({
                      appealId: a.id,
                      decision: 'upheld',
                      notes: 'Verified desk timestamp logs cleanly',
                    });
                    setFeedback(res.message);
                    router.refresh();
                  })
                }
              >
                Resolve Appeal ({a.teamName})
              </Button>
            ))}
        </div>
      </GlassPanel>

      {/* 3. Story Layer Control (Strictly Separate from Competition Scores!) */}
      <GlassPanel className="space-y-3" data-testid="story-panels-admin">
        <div className="flex items-center gap-2 text-gold-300">
          <Map className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">Story Layer Map Controls (Strictly Separate from Judging Scores)</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {storyPanels.map((sp) => (
            <div
              key={sp.zoneId}
              className="flex flex-col justify-between rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">{sp.panelTitle}</span>
                  <StatusPill tone={sp.restorationStatus === 'restored' ? 'success' : 'proposed'}>
                    {sp.restorationStatus}
                  </StatusPill>
                </div>
                <p className="mt-1 text-gold-400">Landmark: {sp.cityLandmark}</p>
                {sp.day1BlankBeat && (
                  <p className="mt-1 font-mono text-warning">DAY-1 BLACKOUT BLANK BEAT</p>
                )}
              </div>

              <Button
                type="button"
                variant="secondary"
                className="mt-3 min-h-[34px] text-[11px]"
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    const res = await updateStoryPanelAction({
                      zoneId: sp.zoneId,
                      restorationStatus: sp.restorationStatus === 'restored' ? 'fractured' : 'restored',
                      day1BlankBeat: false,
                    });
                    setFeedback(res.message);
                    router.refresh();
                  })
                }
              >
                {sp.restorationStatus === 'restored' ? 'Reset to Fractured' : 'Restore Jodhpur Panel'}
              </Button>
            </div>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
}
