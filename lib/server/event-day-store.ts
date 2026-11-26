import crypto from 'node:crypto';
import { EDITION_ID, SEED_EVENTS, SEED_VOLUNTEER_POSTS } from '@/lib/domain/seed-catalogue';
import { ZONES } from '@/lib/config/zones';
import { hashTicketToken } from '@/lib/domain/tickets';
import { getPaymentsHarnessStore } from '@/lib/server/payments-store';
import { getRegistrationHarnessStore } from '@/lib/server/registration-store';
import { computeShiftCoverageSummary, getOpsHarnessStore } from '@/lib/server/ops-store';
import { getPublicHarnessStore } from '@/lib/server/harness-store';
import { queueTransactionalEmail } from '@/lib/server/email/outbox';

export const HACKATHON_DEADLINE_UTC = '2026-12-25T07:30:00.000Z'; // 25 Dec 13:00 IST

// ==============================
// 1. CHECK-IN & OFFLINE PWA
// ==============================
export type CheckinLane = 'lane_1' | 'lane_2' | 'lane_3' | 'lane_4' | 'exceptions' | 'accessibility_faculty';

export interface CheckinScanLogRecord {
  id: string;
  ticketId: string;
  ticketCode: string;
  accessClass: string;
  scanDate: '2026-12-24' | '2026-12-25';
  eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry' | 'denied';
  roomId: string | null;
  laneCode: CheckinLane;
  reason: string | null;
  denialReason: string | null;
  scannedBy: string;
  scannedAt: string;
  isOfflineSync: boolean;
}

export interface OfflineSyncConflict {
  id: string;
  tokenHash: string;
  ticketCode: string;
  scanDate: '2026-12-24' | '2026-12-25';
  eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
  reason: string;
  scannedAt: string;
  resolved: boolean;
  resolutionNotes: string | null;
}

export interface OfflineRosterEntry {
  tokenHash: string;
  ticketCode: string;
  accessClass: string;
  validityDates: string[];
  entitledEventIds: string[];
  status: 'issued' | 'active' | 'used' | 'revoked' | 'transferred' | 'refunded';
}

export interface EncryptedOfflineRosterBundle {
  version: number;
  exportedAtUtc: string;
  expiresAtUtc: string;
  ivHex: string;
  authTagHex: string;
  ciphertextBase64: string;
  hmacSha256: string;
  entryCount: number;
}

// ==============================
// 2. COMPETITION OPS & JUDGING
// ==============================
export interface CompetitionSubmissionRecord {
  id: string;
  eventId: string;
  teamName: string;
  institutionName: string;
  profileId: string;
  repoOrArchiveUrl: string;
  readmeUrl: string;
  slidesUrl: string;
  aiToolDisclosure: string;
  attributionNotes: string;
  isDay1Snapshot: boolean;
  deskLoggedOffline: boolean;
  status: 'submitted' | 'locked' | 'disqualified';
  submittedAt: string;
}

export interface JudgeAssignmentRecord {
  id: string;
  eventId: string;
  judgeProfileId: string;
  judgeName: string;
  judgeInstitutionName: string;
  panelLabel: string;
  status: 'assigned' | 'accepted' | 'recused';
  conflictReason: string | null;
}

export interface JudgeScorecardRecord {
  id: string;
  eventId: string;
  submissionId: string;
  judgeAssignmentId: string;
  judgeProfileId: string;
  scoresByCriterion: Record<string, number>;
  totalScore: number;
  notes: string;
  status: 'draft' | 'submitted' | 'locked';
  submittedAt: string;
}

export interface ProceduralAppealRecord {
  id: string;
  eventId: string;
  teamName: string;
  appellantProfileId: string;
  reason: string;
  status: 'submitted' | 'under_review' | 'upheld' | 'dismissed';
  resolvedBy: string | null;
  resolutionNotes: string | null;
  filedAt: string;
  windowClosesAt: string;
}

export interface SignedOffResultRecord {
  id: string;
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
  isPublished: boolean;
  signedOffBy: string;
  signedOffAt: string;
}

export interface InstitutionalStandingRow {
  divisionId: 'school' | 'college' | 'open';
  institutionId: string;
  institutionName: string;
  pointsTotal: number;
  categoryWins: number;
  podiumCount: number;
  sharedRank: number;
}

// ==============================
// 3. STORY LAYER & ADMIN CENTRE
// ==============================
export interface StoryPanelState {
  zoneId: string;
  panelTitle: string;
  cityLandmark: string;
  restorationStatus: 'fractured' | 'in_progress' | 'restored';
  day1BlankBeat: boolean;
  updatedAt: string;
}

export interface LaunchGateRecord {
  slug: string;
  name: string;
  dueLabel: string;
  targetSummary: string;
  status: 'unapproved' | 'in_review' | 'approved' | 'failed';
  evidence: string | null;
  approverEmail: string | null;
  approvedAt: string | null;
}

export interface RestrictedWelfareIncidentRecord {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'medical' | 'safeguarding' | 'conduct' | 'security' | 'accessibility';
  locationLabel: string;
  summary: string;
  actionTaken: string;
  reportedBy: string;
  status: 'open' | 'resolved' | 'escalated';
  createdAt: string;
}

export type EditionLifecycleStatus =
  | 'draft'
  | 'interest_open'
  | 'registration_open'
  | 'paused'
  | 'sold_out'
  | 'postponed'
  | 'cancelled'
  | 'completed';

interface EventDayState {
  checkinLogs: CheckinScanLogRecord[];
  offlineConflicts: OfflineSyncConflict[];
  dayCapacityCaps: Record<'2026-12-24' | '2026-12-25', number>;
  roomCapacityCaps: Record<string, number>;
  submissions: CompetitionSubmissionRecord[];
  judgeAssignments: JudgeAssignmentRecord[];
  scorecards: JudgeScorecardRecord[];
  appeals: ProceduralAppealRecord[];
  results: SignedOffResultRecord[];
  storyPanels: StoryPanelState[];
  launchGates: LaunchGateRecord[];
  editionStatus: EditionLifecycleStatus;
  emergencyNoticeActive: boolean;
  emergencyNoticeText: string;
  isArchiveMode: boolean;
  welfareIncidents: RestrictedWelfareIncidentRecord[];
  lastRetentionPurgeAt: string | null;
}

const DEFAULT_STORY_PANELS: StoryPanelState[] = Object.values(ZONES).map((z) => ({
  zoneId: z.id,
  panelTitle: z.publicName,
  cityLandmark: z.cityMapPanel,
  restorationStatus: 'fractured',
  day1BlankBeat: z.id === 'fandom',
  updatedAt: new Date().toISOString(),
}));

const DEFAULT_LAUNCH_GATES: LaunchGateRecord[] = [
  {
    slug: 'venue',
    name: 'Written Venue Approval & Occupancy (25 Nov Review / Overdue 24 Nov Target)',
    dueLabel: '25 Nov 2026',
    targetSummary: 'Signed Jodhpur venue agreement + fire/safety capacity letter',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'legal_merchant_entity',
    name: 'Legal Merchant Entity, GST & Esports Publisher Check (28 Nov)',
    dueLabel: '28 Nov 2026',
    targetSummary: 'SIN Technologies / School of AI KYC, Razorpay live settlement & publisher status',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'approved_prices',
    name: 'Director Approved Prices & Rulebooks (28 Nov)',
    dueLabel: '28 Nov 2026',
    targetSummary: 'Signed pass tier pricing & 19 category rulebooks',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'refund_terms',
    name: 'Approved Refund & Cancellation Policy (10 Dec Voluntary Cutoff)',
    dueLabel: '28 Nov 2026',
    targetSummary: 'Legal review sign-off on refund, downgrade, and cancellation terms',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'refund_funding',
    name: 'Full-Size Funding Gate (7 Dec)',
    dueLabel: '7 Dec 2026',
    targetSummary: '₹3,00,000 cleared sponsorship + ₹1,40,250 settled tickets + ₹50,000 stall advances',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'balances_15dec',
    name: 'Sponsor & Stall Final Balances Cleared (15 Dec)',
    dueLabel: '15 Dec 2026',
    targetSummary: 'Remaining 50% sponsor & stall balances settled',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'drills_18dec',
    name: 'Booking Close & Department Drills (18 Dec)',
    dueLabel: '18 Dec 2026',
    targetSummary: 'Category bookings frozen; emergency & scanner drills signed off',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'roster_safety_20dec',
    name: 'Roster/Transfer Freeze & Safety Readiness (20 Dec)',
    dueLabel: '20 Dec 2026',
    targetSummary: 'Transfers locked 18:00 IST; medical/welfare/volunteer rosters ready',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
  {
    slug: 'rehearsal_23dec',
    name: 'Site Walkthrough & Full Technical Rehearsal (23 Dec)',
    dueLabel: '23 Dec 2026',
    targetSummary: '4-lane scanner, /live stage screen, and load-in verified on site',
    status: 'unapproved',
    evidence: null,
    approverEmail: null,
    approvedAt: null,
  },
];

const globalWithEventDay = globalThis as typeof globalThis & {
  __sinverseEventDayState?: EventDayState;
};

export function getEventDayStore(): EventDayState {
  if (!globalWithEventDay.__sinverseEventDayState) {
    globalWithEventDay.__sinverseEventDayState = {
      checkinLogs: [],
      offlineConflicts: [],
      dayCapacityCaps: { '2026-12-24': 800, '2026-12-25': 800 },
      roomCapacityCaps: {
        'main-hall': 400,
        'hackathon-lab': 120,
        'esports-arena-a': 80,
        'esports-arena-b': 80,
      },
      submissions: [],
      judgeAssignments: [],
      scorecards: [],
      appeals: [],
      results: [],
      storyPanels: DEFAULT_STORY_PANELS.map((p) => ({ ...p })),
      launchGates: DEFAULT_LAUNCH_GATES.map((g) => ({ ...g })),
      editionStatus: 'draft',
      emergencyNoticeActive: false,
      emergencyNoticeText: '',
      isArchiveMode: false,
      welfareIncidents: [],
      lastRetentionPurgeAt: null,
    };
  }
  return globalWithEventDay.__sinverseEventDayState;
}

export function resetEventDayStore(): void {
  globalWithEventDay.__sinverseEventDayState = undefined;
  getEventDayStore();
}

function getOfflineEncryptionKey(): Buffer {
  const secret = process.env.OFFLINE_ROSTER_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'sinverse_offline_roster_dev_secret';
  return crypto.createHash('sha256').update(secret).digest();
}

// ====================================================
// 1. CHECK-IN & OFFLINE PWA ENGINE
// ====================================================
export function computeOccupancyStats(scanDate: '2026-12-24' | '2026-12-25') {
  const ed = getEventDayStore();
  const insideSet = new Set<string>();
  const roomInsideCounts: Record<string, number> = {};

  // Chronological fold so entry/re_entry marks inside and exit clears inside
  const ordered = [...ed.checkinLogs]
    .filter((l) => l.scanDate === scanDate && l.eventKind !== 'denied')
    .sort((a, b) => Date.parse(a.scannedAt) - Date.parse(b.scannedAt));

  for (const log of ordered) {
    if (log.eventKind === 'entry' || log.eventKind === 're_entry') {
      insideSet.add(log.ticketId);
    } else if (log.eventKind === 'exit') {
      insideSet.delete(log.ticketId);
    } else if (log.eventKind === 'room_entry' && log.roomId) {
      roomInsideCounts[log.roomId] = (roomInsideCounts[log.roomId] ?? 0) + 1;
    }
  }

  return {
    scanDate,
    dayCap: ed.dayCapacityCaps[scanDate],
    insideCount: insideSet.size,
    roomCaps: ed.roomCapacityCaps,
    roomInsideCounts,
  };
}

export function processCheckinScan(params: {
  rawTokenOrCode: string;
  scanDate: '2026-12-24' | '2026-12-25';
  eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
  roomId: string | null;
  laneCode: CheckinLane;
  reason?: string | null;
  scannedBy: string;
  isOfflineSync?: boolean;
}): {
  ok: boolean;
  ticketCode?: string;
  accessClass?: string;
  validityDates?: string[];
  status?: string;
  denialReason?: string;
} {
  const ed = getEventDayStore();
  const payStore = getPaymentsHarnessStore();
  const opsStore = getOpsHarnessStore();
  const raw = params.rawTokenOrCode.trim();
  const now = new Date().toISOString();

  // Extract token hash if formatted as opaque sinv1:<token>, or check ticketCode / raw hex hash
  let tokenHashLookup: string | null = null;
  if (raw.startsWith('sinv1:')) {
    tokenHashLookup = hashTicketToken(raw.slice(6));
  } else if (/^[a-f0-9]{64}$/i.test(raw)) {
    tokenHashLookup = raw.toLowerCase();
  }

  // Locate across Participant Tickets OR Exhibitor Staff Credentials OR Volunteer Credentials
  let matchedTicket = payStore.tickets.find(
    (t) => (tokenHashLookup && t.tokenHash === tokenHashLookup) || t.ticketCode === raw,
  );

  // Also check Vendor Exhibitor Credentials cleanly via the exact same opaque token pipeline
  if (!matchedTicket && tokenHashLookup) {
    for (const alloc of opsStore.allocations) {
      const cred = alloc.credentials.find((c) => c.tokenHash === tokenHashLookup);
      if (cred) {
        matchedTicket = {
          id: cred.id,
          editionId: EDITION_ID,
          profileId: alloc.vendorApplicationId || alloc.id,
          holderName: cred.staffName,
          holderEmail: '',
          applicationId: alloc.id,
          orderId: alloc.advanceInvoiceOrderId,
          passTypeId: 'two_day',
          passTitleEn: `Exhibitor Staff (${alloc.stallCode})`,
          passTitleHi: 'प्रदर्शक पास',
          pricePaidPaise: 0,
          ticketCode: `EXH-${alloc.stallCode}`,
          tokenHash: cred.tokenHash,
          validityDates: ['2026-12-24', '2026-12-25'],
          bookedEventIds: [],
          bookedEventTitles: [],
          status: cred.status === 'revoked' ? 'revoked' : 'issued',
          revokedAt: null,
          revokeReason: null,
          upgradedFromTicketId: null,
          qrTokenVersion: 1,
          createdAt: alloc.createdAt,
        };
        break;
      }
    }
  }

  if (!matchedTicket) {
    return { ok: false, denialReason: 'UNKNOWN_OR_UNISSUED_CREDENTIAL', status: 'denied' };
  }

  // Minimal PII response payload builder
  const baseView = {
    ticketCode: matchedTicket.ticketCode,
    accessClass: matchedTicket.passTitleEn,
    validityDates: matchedTicket.validityDates,
  };

  if (
    matchedTicket.status === 'revoked' ||
    matchedTicket.status === 'transferred' ||
    matchedTicket.status === 'refunded'
  ) {
    const denial = `CREDENTIAL_${matchedTicket.status.toUpperCase()}`;
    ed.checkinLogs.unshift({
      id: crypto.randomUUID(),
      ticketId: matchedTicket.id,
      ticketCode: matchedTicket.ticketCode,
      accessClass: matchedTicket.passTitleEn,
      scanDate: params.scanDate,
      eventKind: 'denied',
      roomId: params.roomId,
      laneCode: params.laneCode,
      reason: params.reason ?? null,
      denialReason: denial,
      scannedBy: params.scannedBy,
      scannedAt: now,
      isOfflineSync: Boolean(params.isOfflineSync),
    });
    return { ...baseView, ok: false, denialReason: denial, status: matchedTicket.status };
  }

  if (!matchedTicket.validityDates.includes(params.scanDate)) {
    const denial = 'INVALID_FESTIVAL_DATE';
    ed.checkinLogs.unshift({
      id: crypto.randomUUID(),
      ticketId: matchedTicket.id,
      ticketCode: matchedTicket.ticketCode,
      accessClass: matchedTicket.passTitleEn,
      scanDate: params.scanDate,
      eventKind: 'denied',
      roomId: params.roomId,
      laneCode: params.laneCode,
      reason: params.reason ?? null,
      denialReason: denial,
      scannedBy: params.scannedBy,
      scannedAt: now,
      isOfflineSync: Boolean(params.isOfflineSync),
    });
    return { ...baseView, ok: false, denialReason: denial, status: 'denied' };
  }

  const prevScans = ed.checkinLogs
    .filter(
      (l) =>
        l.ticketId === matchedTicket.id &&
        l.scanDate === params.scanDate &&
        (l.eventKind === 'entry' || l.eventKind === 'exit' || l.eventKind === 're_entry'),
    )
    .sort((a, b) => Date.parse(b.scannedAt) - Date.parse(a.scannedAt));

  const lastState = prevScans[0]?.eventKind ?? null;

  if (params.eventKind === 'entry' && (lastState === 'entry' || lastState === 're_entry')) {
    const denial = 'DUPLICATE_ENTRY_ALREADY_INSIDE';
    ed.checkinLogs.unshift({
      id: crypto.randomUUID(),
      ticketId: matchedTicket.id,
      ticketCode: matchedTicket.ticketCode,
      accessClass: matchedTicket.passTitleEn,
      scanDate: params.scanDate,
      eventKind: 'denied',
      roomId: params.roomId,
      laneCode: params.laneCode,
      reason: params.reason ?? null,
      denialReason: denial,
      scannedBy: params.scannedBy,
      scannedAt: now,
      isOfflineSync: Boolean(params.isOfflineSync),
    });
    return { ...baseView, ok: false, denialReason: denial, status: 'denied' };
  }

  if (params.eventKind === 're_entry' && (!params.reason || !params.reason.trim())) {
    return { ...baseView, ok: false, denialReason: 'REENTRY_REASON_REQUIRED', status: 'denied' };
  }

  const occ = computeOccupancyStats(params.scanDate);
  if ((params.eventKind === 'entry' || params.eventKind === 're_entry') && occ.insideCount >= occ.dayCap) {
    return { ...baseView, ok: false, denialReason: 'DAY_CAPACITY_STOP_REACHED', status: 'denied' };
  }

  if (params.eventKind === 'room_entry' && params.roomId) {
    const roomCap = occ.roomCaps[params.roomId];
    const roomInside = occ.roomInsideCounts[params.roomId] ?? 0;
    if (typeof roomCap === 'number' && roomInside >= roomCap) {
      return { ...baseView, ok: false, denialReason: 'ROOM_CAPACITY_STOP_REACHED', status: 'denied' };
    }
  }

  ed.checkinLogs.unshift({
    id: crypto.randomUUID(),
    ticketId: matchedTicket.id,
    ticketCode: matchedTicket.ticketCode,
    accessClass: matchedTicket.passTitleEn,
    scanDate: params.scanDate,
    eventKind: params.eventKind,
    roomId: params.roomId,
    laneCode: params.laneCode,
    reason: params.reason ?? null,
    denialReason: null,
    scannedBy: params.scannedBy,
    scannedAt: now,
    isOfflineSync: Boolean(params.isOfflineSync),
  });

  if (matchedTicket.status === 'issued') {
    matchedTicket.status = 'active';
  }

  return {
    ...baseView,
    ok: true,
    status: params.eventKind === 'exit' ? 'exited' : 'checked_in',
  };
}

export function exportEncryptedMinimizedOfflineRoster(): EncryptedOfflineRosterBundle {
  const payStore = getPaymentsHarnessStore();
  const entries: OfflineRosterEntry[] = payStore.tickets.map((t) => ({
    tokenHash: t.tokenHash,
    ticketCode: t.ticketCode,
    accessClass: t.passTitleEn,
    validityDates: t.validityDates,
    entitledEventIds: t.bookedEventIds,
    status: t.status,
  }));

  const exportedAtUtc = new Date().toISOString();
  const expiresAtUtc = new Date(Date.now() + 12 * 3600_000).toISOString();
  const plaintext = JSON.stringify({ exportedAtUtc, expiresAtUtc, entries });

  const key = getOfflineEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  const ciphertextBase64 = encrypted.toString('base64');
  const hmacSha256 = crypto
    .createHmac('sha256', key)
    .update(`${iv.toString('hex')}:${authTag.toString('hex')}:${ciphertextBase64}`)
    .digest('hex');

  return {
    version: 1,
    exportedAtUtc,
    expiresAtUtc,
    ivHex: iv.toString('hex'),
    authTagHex: authTag.toString('hex'),
    ciphertextBase64,
    hmacSha256,
    entryCount: entries.length,
  };
}

export function decryptOfflineRosterBundle(bundle: EncryptedOfflineRosterBundle): {
  valid: boolean;
  entries: OfflineRosterEntry[];
  reason?: string;
} {
  if (Date.now() > Date.parse(bundle.expiresAtUtc)) {
    return { valid: false, entries: [], reason: 'OFFLINE_ROSTER_EXPIRED' };
  }
  const key = getOfflineEncryptionKey();
  const expectedHmac = crypto
    .createHmac('sha256', key)
    .update(`${bundle.ivHex}:${bundle.authTagHex}:${bundle.ciphertextBase64}`)
    .digest('hex');

  if (expectedHmac !== bundle.hmacSha256) {
    return { valid: false, entries: [], reason: 'OFFLINE_ROSTER_SIGNATURE_INVALID' };
  }

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(bundle.ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(bundle.authTagHex, 'hex'));
  const raw = Buffer.concat([
    decipher.update(Buffer.from(bundle.ciphertextBase64, 'base64')),
    decipher.final(),
  ]).toString('utf8');

  const parsed = JSON.parse(raw) as { entries: OfflineRosterEntry[] };
  return { valid: true, entries: parsed.entries };
}

export function reconcileOfflineScanQueue(
  queuedScans: Array<{
    tokenHash: string;
    ticketCode: string;
    scanDate: '2026-12-24' | '2026-12-25';
    eventKind: 'entry' | 'exit' | 're_entry' | 'room_entry';
    laneCode: CheckinLane;
    reason?: string;
    scannedAt: string;
  }>,
  staffActorId: string,
): { applied: number; conflicts: number } {
  const ed = getEventDayStore();
  let applied = 0;
  let conflicts = 0;

  for (const item of queuedScans) {
    const res = processCheckinScan({
      rawTokenOrCode: item.tokenHash,
      scanDate: item.scanDate,
      eventKind: item.eventKind,
      roomId: null,
      laneCode: item.laneCode,
      reason: item.reason ?? 'Offline queued scan',
      scannedBy: staffActorId,
      isOfflineSync: true,
    });
    if (res.ok) {
      applied++;
    } else {
      conflicts++;
      ed.offlineConflicts.unshift({
        id: crypto.randomUUID(),
        tokenHash: item.tokenHash,
        ticketCode: item.ticketCode,
        scanDate: item.scanDate,
        eventKind: item.eventKind,
        reason: res.denialReason ?? 'CONFLICT',
        scannedAt: item.scannedAt,
        resolved: false,
        resolutionNotes: null,
      });
    }
  }
  return { applied, conflicts };
}

// ====================================================
// 2. COMPETITION OPS, JUDGING, APPEALS & STANDINGS
// ==============================
export function submitHackathonOrCategoryEntry(params: {
  eventId: string;
  teamName: string;
  institutionName: string;
  profileId: string;
  repoOrArchiveUrl: string;
  readmeUrl: string;
  slidesUrl: string;
  aiToolDisclosure: string;
  attributionNotes: string;
  isDay1Snapshot: boolean;
  deskLoggedOffline: boolean;
  nowMs?: number;
}): { ok: boolean; submission?: CompetitionSubmissionRecord; message: string } {
  const now = params.nowMs ?? Date.now();
  if (params.eventId === 'hackathon' && now > Date.parse(HACKATHON_DEADLINE_UTC) && !params.deskLoggedOffline) {
    return {
      ok: false,
      message: 'Hackathon submissions closed 25 Dec 2026 at 13:00 IST. Unlogged late entries are not permitted.',
    };
  }
  if (!params.aiToolDisclosure.trim()) {
    return { ok: false, message: 'Mandatory AI/tool-use disclosure must be completed.' };
  }

  const sub: CompetitionSubmissionRecord = {
    id: crypto.randomUUID(),
    eventId: params.eventId,
    teamName: params.teamName.trim(),
    institutionName: params.institutionName.trim(),
    profileId: params.profileId,
    repoOrArchiveUrl: params.repoOrArchiveUrl.trim(),
    readmeUrl: params.readmeUrl.trim(),
    slidesUrl: params.slidesUrl.trim(),
    aiToolDisclosure: params.aiToolDisclosure.trim(),
    attributionNotes: params.attributionNotes.trim(),
    isDay1Snapshot: params.isDay1Snapshot,
    deskLoggedOffline: params.deskLoggedOffline,
    status: 'submitted',
    submittedAt: new Date(now).toISOString(),
  };

  getEventDayStore().submissions.unshift(sub);
  return { ok: true, submission: sub, message: 'Competition submission saved cleanly.' };
}

export function assignJudgeAndCheckConflict(params: {
  eventId: string;
  judgeProfileId: string;
  judgeName: string;
  judgeInstitutionName: string;
  panelLabel?: string;
}): JudgeAssignmentRecord {
  const ed = getEventDayStore();
  const existing = ed.judgeAssignments.find(
    (j) => j.eventId === params.eventId && j.judgeProfileId === params.judgeProfileId,
  );
  if (existing) return existing;

  const rec: JudgeAssignmentRecord = {
    id: crypto.randomUUID(),
    eventId: params.eventId,
    judgeProfileId: params.judgeProfileId,
    judgeName: params.judgeName,
    judgeInstitutionName: params.judgeInstitutionName,
    panelLabel: params.panelLabel || 'Panel A',
    status: 'assigned',
    conflictReason: null,
  };
  ed.judgeAssignments.unshift(rec);
  return rec;
}

export function declareJudgeConflict(params: {
  assignmentId: string;
  conflictedInstitutionName: string;
  notes: string;
}): { ok: boolean; message: string } {
  const ed = getEventDayStore();
  const ja = ed.judgeAssignments.find((a) => a.id === params.assignmentId);
  if (!ja) return { ok: false, message: 'Judge assignment not found.' };

  ja.status = 'recused';
  ja.conflictReason = `Conflict declared (${params.conflictedInstitutionName}): ${params.notes}`;
  return { ok: true, message: 'Conflict recorded — judge automatically recused from conflicted entries.' };
}

export function submitJudgeScorecard(params: {
  assignmentId: string;
  submissionId: string;
  scoresByCriterion: Record<string, number>;
  notes: string;
}): { ok: boolean; scorecard?: JudgeScorecardRecord; message: string } {
  const ed = getEventDayStore();
  const ja = ed.judgeAssignments.find((a) => a.id === params.assignmentId);
  if (!ja) return { ok: false, message: 'Judge assignment not found.' };

  if (ja.status === 'recused') {
    return { ok: false, message: 'CONFLICT_RECUSED: You are recused due to conflict of interest.' };
  }

  const sub = ed.submissions.find((s) => s.id === params.submissionId);
  if (
    sub &&
    ja.judgeInstitutionName.trim().toLowerCase() === sub.institutionName.trim().toLowerCase()
  ) {
    // Auto-recuse immediately on institution match!
    ja.status = 'recused';
    ja.conflictReason = `Auto-recused: own institution (${sub.institutionName})`;
    return {
      ok: false,
      message: `AUTO_RECUSED: Judge belongs to competing institution (${sub.institutionName}). Scoring blocked.`,
    };
  }

  const eventMeta = SEED_EVENTS.find((e) => e.id === ja.eventId);
  const rubricMaxByKey = new Map<string, number>(
    (eventMeta?.rubric ?? []).map((r) => [r.label, r.weight]),
  );

  let totalScore = 0;
  for (const [k, rawScore] of Object.entries(params.scoresByCriterion)) {
    const cap = rubricMaxByKey.get(k) ?? 100;
    const clamped = Math.max(0, Math.min(cap, Math.round(rawScore)));
    totalScore += clamped;
  }

  const card: JudgeScorecardRecord = {
    id: crypto.randomUUID(),
    eventId: ja.eventId,
    submissionId: params.submissionId,
    judgeAssignmentId: ja.id,
    judgeProfileId: ja.judgeProfileId,
    scoresByCriterion: params.scoresByCriterion,
    totalScore,
    notes: params.notes,
    status: 'submitted',
    submittedAt: new Date().toISOString(),
  };

  ed.scorecards.unshift(card);
  return { ok: true, scorecard: card, message: `Scorecard recorded (${totalScore} pts).` };
}

export function fileProceduralAppeal(params: {
  eventId: string;
  teamName: string;
  appellantProfileId: string;
  reason: string;
}): ProceduralAppealRecord {
  const now = Date.now();
  const appeal: ProceduralAppealRecord = {
    id: crypto.randomUUID(),
    eventId: params.eventId,
    teamName: params.teamName,
    appellantProfileId: params.appellantProfileId,
    reason: params.reason.trim(),
    status: 'submitted',
    resolvedBy: null,
    resolutionNotes: null,
    filedAt: new Date(now).toISOString(),
    windowClosesAt: new Date(now + 30 * 60_000).toISOString(),
  };
  getEventDayStore().appeals.unshift(appeal);
  return appeal;
}

export function resolveProceduralAppeal(params: {
  appealId: string;
  leadProfileId: string;
  decision: 'upheld' | 'dismissed';
  notes: string;
}): { ok: boolean; message: string } {
  const ed = getEventDayStore();
  const ap = ed.appeals.find((a) => a.id === params.appealId);
  if (!ap) return { ok: false, message: 'Appeal not found.' };
  ap.status = params.decision;
  ap.resolvedBy = params.leadProfileId;
  ap.resolutionNotes = params.notes;
  return { ok: true, message: `Appeal ${params.decision}.` };
}

export function signOffAndPublishResult(params: {
  eventId: string;
  divisionId: 'school' | 'college' | 'open';
  teamName: string;
  participantDisplayName: string;
  institutionId: string;
  institutionName: string;
  rank: number;
  finalScore: number;
  consentPublished: boolean;
  isDelayed?: boolean;
  signedOffBy: string;
}): SignedOffResultRecord {
  const ed = getEventDayStore();
  // Lock all existing scorecards for this event
  for (const sc of ed.scorecards) {
    if (sc.eventId === params.eventId) sc.status = 'locked';
  }

  const res: SignedOffResultRecord = {
    id: crypto.randomUUID(),
    eventId: params.eventId,
    divisionId: params.divisionId,
    teamName: params.teamName,
    participantDisplayName: params.participantDisplayName,
    institutionId: params.institutionId,
    institutionName: params.institutionName,
    rank: params.rank,
    finalScore: params.finalScore,
    consentPublished: params.consentPublished,
    isDelayed: Boolean(params.isDelayed),
    isPublished: true,
    signedOffBy: params.signedOffBy,
    signedOffAt: new Date().toISOString(),
  };
  ed.results.push(res);
  return res;
}

/**
 * Institutional trophy calculation strictly per guide §11:
 * Best result per institution per category (`1st=10, 2nd=6, 3rd=3`); ties resolved by category wins -> podium count -> shared;
 * separate school vs college standings!
 */
export function computeInstitutionalStandings(
  divisionId: 'school' | 'college',
): InstitutionalStandingRow[] {
  const ed = getEventDayStore();
  const divResults = ed.results.filter((r) => r.divisionId === divisionId && r.isPublished);

  // Best result per institution per category (eventId)
  const bestByInstEvent = new Map<string, { institutionId: string; institutionName: string; rank: number; points: number }>();
  for (const r of divResults) {
    if (r.rank < 1 || r.rank > 3) continue;
    const pts = r.rank === 1 ? 10 : r.rank === 2 ? 6 : 3;
    const key = `${r.institutionId}::${r.eventId}`;
    const prev = bestByInstEvent.get(key);
    if (!prev || pts > prev.points) {
      bestByInstEvent.set(key, {
        institutionId: r.institutionId,
        institutionName: r.institutionName,
        rank: r.rank,
        points: pts,
      });
    }
  }

  const totals = new Map<string, InstitutionalStandingRow>();
  for (const entry of bestByInstEvent.values()) {
    const cur = totals.get(entry.institutionId) ?? {
      divisionId,
      institutionId: entry.institutionId,
      institutionName: entry.institutionName,
      pointsTotal: 0,
      categoryWins: 0,
      podiumCount: 0,
      sharedRank: 1,
    };
    cur.pointsTotal += entry.points;
    if (entry.rank === 1) cur.categoryWins += 1;
    cur.podiumCount += 1;
    totals.set(entry.institutionId, cur);
  }

  const sorted = Array.from(totals.values()).sort(
    (a, b) =>
      b.pointsTotal - a.pointsTotal ||
      b.categoryWins - a.categoryWins ||
      b.podiumCount - a.podiumCount ||
      a.institutionName.localeCompare(b.institutionName),
  );

  // Assign shared ranks on exact point/win/podium ties
  sorted.forEach((row, idx) => {
    if (idx === 0) {
      row.sharedRank = 1;
    } else {
      const prev = sorted[idx - 1]!;
      const isExactTie =
        row.pointsTotal === prev.pointsTotal &&
        row.categoryWins === prev.categoryWins &&
        row.podiumCount === prev.podiumCount;
      row.sharedRank = isExactTie ? prev.sharedRank : idx + 1;
    }
  });

  return sorted;
}

// ====================================================
// 4. ORGANIZER COMMAND CENTER REAL METRICS & GOVERNANCE
// ====================================================
export function getOrganizerCommandMetrics() {
  const ed = getEventDayStore();
  const regStore = getRegistrationHarnessStore();
  const payStore = getPaymentsHarnessStore();
  const opsStore = getOpsHarnessStore();
  const pubStore = getPublicHarnessStore();

  const appsByStage: Record<string, number> = {};
  for (const app of regStore.applications) {
    appsByStage[app.status] = (appsByStage[app.status] ?? 0) + 1;
  }

  const day24Occ = computeOccupancyStats('2026-12-24');
  const day25Occ = computeOccupancyStats('2026-12-25');

  const capturedRevenuePaise = payStore.orders
    .filter((o) => o.paymentStatus === 'captured' || o.paymentStatus === 'settled')
    .reduce((sum, o) => sum + o.totalPaise, 0);
  const refundedPaise = payStore.refunds
    .filter((r) => r.makerCheckerStatus === 'approved' || r.status === 'settled')
    .reduce((sum, r) => sum + r.amountPaise, 0);
  const clearedSponsorCashPaise = opsStore.sponsors.reduce(
    (sum, sp) => sum + sp.clearedAmountPaise,
    0,
  );
  const stallAdvancesPaise = opsStore.allocations.reduce(
    (sum, a) => sum + a.advancePaiseDue,
    0,
  );

  const shiftCoverage = computeShiftCoverageSummary();
  const volTargetTotal = shiftCoverage.reduce((s, c) => s + c.totalTarget, 0);
  const volAssignedTotal = shiftCoverage.reduce((s, c) => s + c.totalAssigned, 0);

  return {
    actuals: {
      interestLeadsCount: pubStore.interestRegistrations.length,
      applicationsCount: regStore.applications.length,
      appsByStage,
      verifiedRegistrationsCount: regStore.applications.filter((a) =>
        ['held', 'payment_pending', 'confirmed'].includes(a.status),
      ).length,
      paidOrdersCount: payStore.orders.filter(
        (o) => o.paymentStatus === 'captured' || o.paymentStatus === 'settled',
      ).length,
      waitlistCount: regStore.waitlist.length,
      day24HeldOrUsed: regStore.buckets.get('day-2026-12-24')?.usedCount ?? 0,
      day25HeldOrUsed: regStore.buckets.get('day-2026-12-25')?.usedCount ?? 0,
      day24CheckedInInside: day24Occ.insideCount,
      day25CheckedInInside: day25Occ.insideCount,
      capturedRevenuePaise,
      refundedPaise,
      clearedSponsorCashPaise,
      stallAdvancesPaise,
      volunteerAssignedSlots: volAssignedTotal,
      volunteerTargetSlots: volTargetTotal,
      shiftPostCatalogCount: SEED_VOLUNTEER_POSTS.length,
    },
    targets: {
      dailyPlacesTarget: 800,
      dailyComplimentaryInsideTarget: 50,
      sponsorshipTotalTargetPaise: 40_000_000, // ₹4,00,000
      sevenDecSponsorGatePaise: 30_000_000, // ₹3,00,000
      passReceiptsFullTargetPaise: 28_050_000, // ₹2,80,500
      sevenDecPassGatePaise: 14_025_000, // ₹1,40,250
      sevenDecStallGatePaise: 5_000_000, // ₹50,000
    },
    launchGates: ed.launchGates,
    editionStatus: ed.editionStatus,
    emergencyNoticeActive: ed.emergencyNoticeActive,
    emergencyNoticeText: ed.emergencyNoticeText,
    isArchiveMode: ed.isArchiveMode,
    lastRetentionPurgeAt: ed.lastRetentionPurgeAt,
  };
}

export async function updateEditionLifecycleWithNotice(params: {
  nextStatus: EditionLifecycleStatus;
  emergencyActive: boolean;
  emergencyText: string;
  archiveMode: boolean;
}): Promise<{ ok: boolean; notifiedCount: number; message: string }> {
  const ed = getEventDayStore();
  const prevStatus = ed.editionStatus;
  ed.editionStatus = params.nextStatus;
  ed.emergencyNoticeActive = params.emergencyActive;
  ed.emergencyNoticeText = params.emergencyText.trim();
  ed.isArchiveMode = params.archiveMode;

  let notifiedCount = 0;
  if (
    prevStatus !== params.nextStatus &&
    ['paused', 'postponed', 'cancelled'].includes(params.nextStatus)
  ) {
    const regStore = getRegistrationHarnessStore();
    for (const app of regStore.applications) {
      await queueTransactionalEmail({
        recipientProfileId: app.applicantProfileId,
        recipientEmail: app.applicantEmail,
        templateKey: 'schedule_change',
        locale: 'en',
        payload: {
          applicationId: app.id,
          note: `Edition status changed to ${params.nextStatus.toUpperCase()}. See /refunds and /account for details.`,
        },
      });
      notifiedCount++;
    }
  }

  return {
    ok: true,
    notifiedCount,
    message: `Edition lifecycle set to ${params.nextStatus}. Queued ${notifiedCount} buyer notification(s).`,
  };
}

export function runContactRetentionPurge30Days(): { purgedCount: number; ranAt: string } {
  const ed = getEventDayStore();
  const pubStore = getPublicHarnessStore();
  const cutoff = Date.now() - 30 * 86_400_000;
  let purged = 0;
  if (ed.isArchiveMode) {
    const before = pubStore.interestRegistrations.length;
    pubStore.interestRegistrations = pubStore.interestRegistrations.filter(
      (s) => Date.parse(s.createdAt) >= cutoff,
    );
    purged = before - pubStore.interestRegistrations.length;
  }
  const now = new Date().toISOString();
  ed.lastRetentionPurgeAt = now;
  return { purgedCount: purged, ranAt: now };
}
