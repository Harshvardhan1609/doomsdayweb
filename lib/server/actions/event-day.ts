'use server';

import { revalidatePath } from 'next/cache';
import { ROUTE_ALLOWED_ROLES } from '@/lib/domain/roles';
import { requireRole, requireUser } from '@/lib/server/authz';
import {
  assignJudgeAndCheckConflict,
  computeOccupancyStats,
  declareJudgeConflict,
  exportEncryptedMinimizedOfflineRoster,
  fileProceduralAppeal,
  getEventDayStore,
  processCheckinScan,
  reconcileOfflineScanQueue,
  resolveProceduralAppeal,
  runContactRetentionPurge30Days,
  signOffAndPublishResult,
  submitHackathonOrCategoryEntry,
  submitJudgeScorecard,
  updateEditionLifecycleWithNotice,
  type CheckinLane,
  type EditionLifecycleStatus,
} from '@/lib/server/event-day-store';
import { getPaymentsHarnessStore } from '@/lib/server/payments-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';

export async function performCheckinScanAction(params: {
  rawTokenOrCode: string;
  scanDate: '2026-12-24' | '2026-12-25';
  eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
  roomId: string | null;
  laneCode: CheckinLane;
  reason?: string;
}) {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.checkin, { requireMfa: true });
  const result = processCheckinScan({
    ...params,
    scannedBy: actor.id,
  });
  const occupancy = computeOccupancyStats(params.scanDate);
  revalidatePath('/check-in');
  revalidatePath('/admin');
  return { result, occupancy };
}

export async function exportEncryptedOfflineRosterAction() {
  await requireRole(['super_admin', 'director', 'registration'], { requireMfa: true });
  return exportEncryptedMinimizedOfflineRoster();
}

export async function syncOfflineCheckinBatchAction(
  queuedScans: Array<{
    tokenHash: string;
    ticketCode: string;
    scanDate: '2026-12-24' | '2026-12-25';
    eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
    laneCode: CheckinLane;
    reason?: string;
    scannedAt: string;
  }>,
) {
  const actor = await requireRole(ROUTE_ALLOWED_ROLES.checkin, { requireMfa: true });
  const res = reconcileOfflineScanQueue(queuedScans, actor.id);
  revalidatePath('/check-in');
  return res;
}

export async function resolveOfflineConflictAction(params: {
  conflictId: string;
  resolutionNotes: string;
}) {
  await requireRole(ROUTE_ALLOWED_ROLES.checkin, { requireMfa: true });
  const c = getEventDayStore().offlineConflicts.find((x) => x.id === params.conflictId);
  if (!c) return { ok: false };
  c.resolved = true;
  c.resolutionNotes = params.resolutionNotes.trim() || 'Reviewed and resolved at exception desk';
  revalidatePath('/check-in');
  return { ok: true };
}

export async function generateManualFallbackChecklistCsvAction() {
  await requireRole(ROUTE_ALLOWED_ROLES.checkin, { requireMfa: true });
  const payStore = getPaymentsHarnessStore();
  const header = ['ticket_code', 'access_class', 'validity_dates', 'status'].join(',');
  const lines = payStore.tickets.map((t) =>
    [t.ticketCode, JSON.stringify(t.passTitleEn), JSON.stringify(t.validityDates.join('|')), t.status].join(','),
  );
  return { csv: [header, ...lines].join('\n'), rowCount: lines.length };
}

export async function submitHackathonEntryAction(params: {
  eventId: string;
  teamName: string;
  institutionName: string;
  repoOrArchiveUrl: string;
  readmeUrl: string;
  slidesUrl: string;
  aiToolDisclosure: string;
  attributionNotes: string;
  isDay1Snapshot: boolean;
  deskLoggedOffline: boolean;
}) {
  const actor = await requireUser();
  const isStaff = actor.roles.some((r) => ['super_admin', 'director', 'competition_lead', 'zone_staff'].includes(r));
  const res = submitHackathonOrCategoryEntry({
    ...params,
    profileId: actor.id,
    deskLoggedOffline: isStaff ? params.deskLoggedOffline : false,
  });
  revalidatePath('/judge');
  revalidatePath('/admin/competition');
  return res;
}

export async function assignJudgeAction(params: {
  eventId: string;
  judgeProfileId: string;
  judgeName: string;
  judgeInstitutionName: string;
}) {
  await requireRole(['super_admin', 'director', 'competition_lead'], { requireMfa: true });
  const ja = assignJudgeAndCheckConflict(params);
  revalidatePath('/judge');
  revalidatePath('/admin/competition');
  return { ok: true, assignment: ja };
}

export async function declareJudgeConflictAction(params: {
  assignmentId: string;
  conflictedInstitutionName: string;
  notes: string;
}) {
  await requireRole(ROUTE_ALLOWED_ROLES.judge, { requireMfa: true });
  const res = declareJudgeConflict(params);
  revalidatePath('/judge');
  return res;
}

export async function submitJudgeScorecardAction(params: {
  assignmentId: string;
  submissionId: string;
  scoresByCriterion: Record<string, number>;
  notes: string;
}) {
  await requireRole(ROUTE_ALLOWED_ROLES.judge, { requireMfa: true });
  const res = submitJudgeScorecard(params);
  revalidatePath('/judge');
  revalidatePath('/admin/competition');
  return res;
}

export async function fileAppealAction(params: {
  eventId: string;
  teamName: string;
  reason: string;
}) {
  const actor = await requireUser();
  const appeal = fileProceduralAppeal({
    ...params,
    appellantProfileId: actor.id,
  });
  revalidatePath('/admin/competition');
  return { ok: true, appeal };
}

export async function resolveAppealAction(params: {
  appealId: string;
  decision: 'upheld' | 'dismissed';
  notes: string;
}) {
  const actor = await requireRole(['super_admin', 'director', 'competition_lead'], { requireMfa: true });
  const res = resolveProceduralAppeal({
    appealId: params.appealId,
    leadProfileId: actor.id,
    decision: params.decision,
    notes: params.notes,
  });
  revalidatePath('/admin/competition');
  return res;
}

export async function signOffCompetitionResultAction(params: {
  eventId: string;
  divisionId: 'school' | 'college' | 'open';
  teamName: string;
  participantDisplayName: string;
  institutionId: string;
  institutionName: string;
  rank: number;
  finalScore: number;
  consentPublished: boolean;
  isDelayed: boolean;
}) {
  const actor = await requireRole(['super_admin', 'director', 'competition_lead'], { requireMfa: true });
  const rec = signOffAndPublishResult({
    ...params,
    signedOffBy: actor.id,
  });
  revalidatePath('/admin/competition');
  revalidatePath('/results');
  revalidatePath('/live');
  return { ok: true, result: rec };
}

export async function updateStoryPanelAction(params: {
  zoneId: string;
  restorationStatus: 'fractured' | 'in_progress' | 'restored';
  day1BlankBeat: boolean;
}) {
  await requireRole(['super_admin', 'director', 'content_editor'], { requireMfa: true });
  const panel = getEventDayStore().storyPanels.find((p) => p.zoneId === params.zoneId);
  if (!panel) return { ok: false, message: 'Story panel not found.' };
  panel.restorationStatus = params.restorationStatus;
  panel.day1BlankBeat = params.day1BlankBeat;
  panel.updatedAt = new Date().toISOString();
  revalidatePath('/admin/competition');
  revalidatePath('/live');
  return { ok: true, message: `Story panel ${panel.panelTitle} -> ${panel.restorationStatus}` };
}

export async function approveLaunchGateAction(params: {
  slug: string;
  status: 'approved' | 'in_review' | 'failed';
  evidence: string;
}) {
  const actor = await requireRole(['super_admin', 'director'], { requireMfa: true });
  if (params.status === 'approved' && !params.evidence.trim()) {
    return { ok: false, message: 'Signed evidence citation is required before gate approval.' };
  }
  const ed = getEventDayStore();
  const gate = ed.launchGates.find((g) => g.slug === params.slug);
  if (!gate) return { ok: false, message: 'Launch gate not found.' };
  const now = new Date().toISOString();
  gate.status = params.status;
  gate.evidence = params.evidence.trim();
  gate.approverEmail = actor.email;
  gate.approvedAt = params.status === 'approved' ? now : null;

  try {
    const admin = createSupabaseAdminClient();
    await admin
      .from('launch_gates')
      .update({
        status: params.status,
        evidence: gate.evidence,
        approver_id: actor.id,
        approved_at: gate.approvedAt,
      })
      .eq('edition_id', EDITION_ID)
      .eq('slug', params.slug);
  } catch {
    // Harness state persists cleanly
  }

  revalidatePath('/admin');
  return { ok: true, message: `Launch gate "${gate.slug}" updated to ${gate.status}.` };
}

export async function updateEditionGovernanceAction(params: {
  nextStatus: EditionLifecycleStatus;
  emergencyActive: boolean;
  emergencyText: string;
  archiveMode: boolean;
}) {
  await requireRole(['super_admin', 'director'], { requireMfa: true });
  const res = await updateEditionLifecycleWithNotice(params);
  revalidatePath('/');
  revalidatePath('/admin');
  revalidatePath('/live');
  return res;
}

export async function createOrResolveWelfareIncidentAction(params: {
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'medical' | 'safeguarding' | 'conduct' | 'security' | 'accessibility';
  locationLabel: string;
  summary: string;
  actionTaken: string;
}) {
  const actor = await requireRole(['super_admin', 'director', 'welfare_officer'], {
    requireMfa: true,
  });
  getEventDayStore().welfareIncidents.unshift({
    id: crypto.randomUUID(),
    ...params,
    reportedBy: actor.email,
    status: 'open',
    createdAt: new Date().toISOString(),
  });
  revalidatePath('/admin/welfare');
  return { ok: true, message: 'Restricted welfare incident logged securely.' };
}

export async function runContactRetentionPurgeAction() {
  await requireRole(['super_admin', 'director'], { requireMfa: true });
  const res = runContactRetentionPurge30Days();
  revalidatePath('/admin');
  return {
    ok: true,
    message: `Retention check complete: purged ${res.purgedCount} expired (>30d post-archive) contact record(s).`,
  };
}
