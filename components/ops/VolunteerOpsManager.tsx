'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Award, CheckCircle2, FileText, ShieldAlert, Upload } from 'lucide-react';
import { Button, GlassPanel, Input, StatusPill } from '@/components/ui';
import { SEED_VOLUNTEER_POSTS } from '@/lib/domain/seed-catalogue';
import { DOOM_ARMY_MILESTONES } from '@/lib/domain/ops-rules';
import type {
  ShiftSlot,
  VolunteerApplicationRecord,
  VolunteerCertificateRecord,
  VolunteerShiftAssignment,
  VolunteerStatus,
} from '@/lib/server/ops-store';
import {
  assignVolunteerShiftAction,
  getVolunteerResumeLinkAction,
  importVolunteerCsvAction,
  issueVolunteerCertificateAction,
  logVolunteerAttendanceAction,
  revokeVolunteerCertificateAction,
  updateVolunteerPipelineAction,
} from '@/lib/server/actions/ops';

export interface CoverageShiftRow {
  shift: ShiftSlot;
  totalTarget: number;
  totalAssigned: number;
  totalGap: number;
  posts: Array<{
    postId: string;
    titleEn: string;
    targetCount: number;
    assignedCount: number;
    gapCount: number;
  }>;
}

export function VolunteerOpsManager({
  volunteers,
  shifts,
  assignments,
  coverage,
  certificates,
}: {
  volunteers: VolunteerApplicationRecord[];
  shifts: ShiftSlot[];
  assignments: VolunteerShiftAssignment[];
  coverage: CoverageShiftRow[];
  certificates: VolunteerCertificateRecord[];
}) {
  const router = useRouter();
  const [csvText, setCsvText] = useState(
    'full_name,email,phone,institution_or_course,is_18_plus,preferred_post_1,preferred_shift,email_received_at,skills\nRohan Verma,rohan.vol@mbm.ac.in,9829001122,MBM B.Tech ECE 3rd Year,true,entry-scanning,A,2026-11-26T09:00:00Z,Queue ops',
  );
  const [selectedVolId, setSelectedVolId] = useState<string>(volunteers[0]?.id ?? '');
  const [selectedShiftId, setSelectedShiftId] = useState<string>(shifts[0]?.id ?? 'shift-24-A');
  const [selectedPostId, setSelectedPostId] = useState<string>(SEED_VOLUNTEER_POSTS[0]?.id ?? 'entry-scanning');
  const [overrideReason, setOverrideReason] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedVolCount = volunteers.filter((v) => v.status === 'selected').length;
  const reserveVolCount = volunteers.filter((v) => v.status === 'reserve').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="type-h1">Doom Army Volunteer Operations</h1>
          <p className="type-small text-gold-400">
            Target: 80 assigned + 8 relief · Actual selected: {selectedVolCount} · Reserve: {reserveVolCount} · 40 posts/shift across 12 roles
          </p>
        </div>
      </div>

      {feedback && (
        <div role="status" data-testid="volunteer-ops-feedback" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* 1. Guide §4 Milestones Checklist */}
      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Guide §4 Operational Milestones Checklist</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {DOOM_ARMY_MILESTONES.map((ms) => (
            <div
              key={ms.id}
              className="flex items-start justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 px-3 py-2 text-xs"
            >
              <div>
                <p className="font-semibold text-white">{ms.title}</p>
                <p className="text-gold-400">
                  {ms.dateLabel} · Owner: <span className="font-mono text-emerald-300">{ms.ownerRole}</span>
                </p>
              </div>
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-gold-500/60" aria-hidden="true" />
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* 2. Email CSV Import with Dedupe */}
      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2 text-gold-300">
          <Upload className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">Import Email Applications CSV (ceo@sintechnologies.in)</h2>
        </div>
        <textarea
          aria-label="Email volunteer CSV payload"
          rows={3}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          className="w-full rounded-[4px] border border-obsidian-600 bg-obsidian-950 p-3 font-mono text-xs text-white"
        />
        <Button
          type="button"
          variant="secondary"
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const res = await importVolunteerCsvAction(csvText);
              setFeedback(res.message);
              router.refresh();
            })
          }
        >
          Import &amp; Dedupe (Email + Phone)
        </Button>
      </GlassPanel>

      {/* 3. Volunteer Pipeline, Under-18 Flag & Restricted Private Resume + Emergency Contact */}
      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Applicant Pipeline ({volunteers.length})</h2>
        {volunteers.length === 0 ? (
          <p className="text-xs text-gold-400">No volunteer records yet. Import CSV above or enable web intake.</p>
        ) : (
          <div className="space-y-2">
            {volunteers.map((v) => (
              <div
                key={v.id}
                data-testid={`vol-row-${v.id}`}
                className="space-y-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-semibold text-white">{v.fullName}</span>{' '}
                    <span className="font-mono text-gold-400">
                      ({v.email} · {v.phone})
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <StatusPill tone={v.status === 'selected' ? 'success' : 'proposed'}>
                        {v.status}
                      </StatusPill>
                      <StatusPill tone="neutral">{v.intakeChannel}</StatusPill>
                      {v.under18Flagged && (
                        <StatusPill tone="warning">
                          <ShieldAlert className="mr-1 h-3 w-3" aria-hidden="true" />
                          UNDER-18 RESTRICTED
                        </StatusPill>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(['screening', 'shortlisted', 'selected', 'reserve', 'declined'] as VolunteerStatus[]).map(
                      (nextSt) => (
                        <Button
                          key={nextSt}
                          type="button"
                          variant={nextSt === 'selected' ? 'primary' : 'ghost'}
                          className="min-h-[34px] px-2 text-[11px]"
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              const res = await updateVolunteerPipelineAction({
                                volunteerId: v.id,
                                status: nextSt,
                              });
                              setFeedback(res.message);
                              router.refresh();
                            })
                          }
                        >
                          {nextSt}
                        </Button>
                      ),
                    )}
                    {v.resumeStoragePath && (
                      <Button
                        type="button"
                        variant="secondary"
                        className="min-h-[34px] px-2 text-[11px]"
                        onClick={async () => {
                          const res = await getVolunteerResumeLinkAction(v.id);
                          if (res.ok && res.signedUrl) {
                            window.open(res.signedUrl, '_blank', 'noopener,noreferrer');
                          } else {
                            setFeedback(res.message ?? 'Unable to open signed resume.');
                          }
                        }}
                      >
                        <FileText className="mr-1 h-3 w-3" aria-hidden="true" />
                        Signed Resume URL
                      </Button>
                    )}
                  </div>
                </div>

                {v.emergencyContact && (
                  <p className="text-emerald-300">
                    Emergency Contact (restricted): {v.emergencyContact.contactName} ({v.emergencyContact.relationship}) · {v.emergencyContact.contactPhone}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* 4. Shift Planner & Live Coverage Matrix */}
      <GlassPanel className="space-y-4">
        <h2 className="type-h3 text-gold-300">Shift Planner &amp; 40-Post Coverage Matrix</h2>
        <div className="grid gap-3 md:grid-cols-4">
          <select
            aria-label="Select volunteer for shift"
            value={selectedVolId || volunteers[0]?.id || ''}
            onChange={(e) => setSelectedVolId(e.target.value)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            {volunteers.map((v) => (
              <option key={v.id} value={v.id}>
                {v.fullName} ({v.is18Plus ? '18+' : 'Under 18'})
              </option>
            ))}
          </select>

          <select
            aria-label="Select shift"
            value={selectedShiftId}
            onChange={(e) => setSelectedShiftId(e.target.value)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.timeLabelIst}
              </option>
            ))}
          </select>

          <select
            aria-label="Select volunteer post"
            value={selectedPostId}
            onChange={(e) => setSelectedPostId(e.target.value)}
            className="min-h-[42px] rounded-[4px] border border-obsidian-600 bg-obsidian-950 px-2 text-xs text-white"
          >
            {SEED_VOLUNTEER_POSTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleEn} (cap {p.count})
              </option>
            ))}
          </select>

          <Input
            aria-label="Double shift override reason"
            placeholder="Override reason (if 2nd shift/day)"
            value={overrideReason}
            onChange={(e) => setOverrideReason(e.target.value)}
          />
        </div>

        <Button
          type="button"
          variant="primary"
          disabled={isPending || volunteers.length === 0}
          onClick={() =>
            startTransition(async () => {
              const targetVolId = selectedVolId || volunteers[0]?.id;
              if (!targetVolId) return;
              const res = await assignVolunteerShiftAction({
                volunteerApplicationId: targetVolId,
                shiftId: selectedShiftId,
                postId: selectedPostId,
                overrideReason,
              });
              setFeedback(res.message);
              router.refresh();
            })
          }
        >
          Assign Volunteer to Post × Shift
        </Button>

        <div className="grid gap-3 md:grid-cols-2">
          {coverage.map((c) => (
            <div
              key={c.shift.id}
              className="rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
            >
              <div className="flex items-center justify-between font-semibold text-white">
                <span>{c.shift.timeLabelIst}</span>
                <span className="font-mono text-gold-300">
                  {c.totalAssigned}/{c.totalTarget} filled (Gap {c.totalGap})
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-gold-400">
                {c.posts.map((p) => (
                  <div key={p.postId} className="flex justify-between pr-2">
                    <span className="truncate">{p.postId}</span>
                    <span className="font-mono text-white">
                      {p.assignedCount}/{p.targetCount}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </GlassPanel>

      {/* 5. Attendance, 14:00-14:30 Handover & Certificates */}
      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2 text-gold-300">
          <Award className="h-4 w-4" aria-hidden="true" />
          <h2 className="type-h3">Attendance, 14:00–14:30 Handover &amp; Certificates</h2>
        </div>

        {assignments.map((a) => {
          const vol = volunteers.find((v) => v.id === a.volunteerApplicationId);
          return (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
            >
              <div>
                <p className="font-semibold text-white">
                  {vol?.fullName ?? a.volunteerApplicationId} · {a.postId} ({a.shiftId})
                </p>
                <p className="text-gold-400">
                  Verified: {a.verifiedMinutes} mins · Training/Drill/Rehearsal:{' '}
                  {[a.training12DecPresent && '12Dec', a.drill18DecPresent && '18Dec', a.rehearsal23DecPresent && '23Dec']
                    .filter(Boolean)
                    .join(', ') || 'Pending'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  className="min-h-[36px] px-2.5 text-[11px]"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await logVolunteerAttendanceAction({
                        assignmentId: a.id,
                        training12Dec: true,
                        drill18Dec: true,
                        rehearsal23Dec: true,
                        verifiedMinutes: 360,
                        handoverNotes: '14:00–14:30 IST handover completed with Shift B lead',
                      });
                      setFeedback(res.message);
                      router.refresh();
                    })
                  }
                >
                  Log 6h Service + Drills
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  className="min-h-[36px] px-2.5 text-[11px]"
                  onClick={() =>
                    startTransition(async () => {
                      const res = await issueVolunteerCertificateAction(a.volunteerApplicationId);
                      setFeedback(res.message);
                      router.refresh();
                    })
                  }
                >
                  Issue Certificate
                </Button>
              </div>
            </div>
          );
        })}

        {certificates.length > 0 && (
          <div className="space-y-2 border-t border-obsidian-700 pt-3">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-900 px-3 py-2 text-xs"
              >
                <div>
                  <Link href={`/verify/${cert.verificationCode}`} className="font-mono font-semibold text-emerald-300 underline">
                    {cert.verificationCode}
                  </Link>{' '}
                  <span className="text-white">· {cert.recipientName} ({cert.verifiedHours} hrs)</span>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill tone={cert.status === 'issued' ? 'success' : 'danger'}>{cert.status}</StatusPill>
                  {cert.status === 'issued' && (
                    <Button
                      type="button"
                      variant="destructive"
                      className="min-h-[32px] px-2 text-[11px]"
                      onClick={() =>
                        startTransition(async () => {
                          const res = await revokeVolunteerCertificateAction(
                            cert.verificationCode,
                            'Superseded / audited correction',
                          );
                          setFeedback(res.message);
                          router.refresh();
                        })
                      }
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
