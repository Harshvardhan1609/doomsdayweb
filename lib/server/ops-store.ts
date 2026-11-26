import crypto from 'node:crypto';
import { SEED_STALL_TYPES, SEED_VOLUNTEER_POSTS, EDITION_ID } from '@/lib/domain/seed-catalogue';
import {
  ADULT_ONLY_VOLUNTEER_POST_IDS,
  DOOM_ARMY_MILESTONES,
  MAX_SPONSOR_GUEST_COMP_PER_DAY,
  isValidHttpsUrl,
  isValidPdfUpload,
  sanitizeSvgMarkup,
} from '@/lib/domain/ops-rules';
import {
  buildOpaqueQrPayload,
  generateOpaqueTicketToken,
  hashTicketToken,
} from '@/lib/domain/tickets';
import { getPaidLaunchGateState } from '@/lib/payments/gates';
import { razorpayAdapter } from '@/lib/payments/razorpay';
import { getPaymentsHarnessStore } from '@/lib/server/payments-store';
import { queueTransactionalEmail } from '@/lib/server/email/outbox';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

// ==============================
// A. DOOM ARMY DATA TYPES
// ==============================
export type VolunteerStatus =
  | 'received'
  | 'screening'
  | 'shortlisted'
  | 'selected'
  | 'reserve'
  | 'declined'
  | 'withdrawn';

export interface VolunteerApplicationRecord {
  id: string;
  editionId: string;
  profileId: string | null;
  fullName: string;
  email: string;
  phone: string;
  institutionOrCourse: string;
  is18Plus: boolean;
  under18Flagged: boolean;
  preferredPost1: string;
  preferredPost2: string;
  preferredShift: 'A' | 'B' | 'either';
  availableDates: Array<'2026-12-24' | '2026-12-25'>;
  training12DecAvailable: boolean;
  drill18DecAvailable: boolean;
  rehearsal23DecAvailable: boolean;
  skills: string;
  experience: string;
  intakeChannel: 'email_import' | 'web_form';
  emailReceivedAt: string | null;
  resumeStoragePath: string | null;
  status: VolunteerStatus;
  reviewNotes: string | null;
  callScheduledAt: string | null;
  acceptedByVolunteerAt: string | null;
  emergencyContact: {
    contactName: string;
    relationship: string;
    contactPhone: string;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShiftSlot {
  id: string;
  shiftCode: 'A' | 'B';
  shiftDate: '2026-12-24' | '2026-12-25';
  timeLabelIst: string;
}

export interface VolunteerShiftAssignment {
  id: string;
  shiftId: string;
  volunteerApplicationId: string;
  postId: string;
  isRelief: boolean;
  overrideReason: string | null;
  status: 'assigned' | 'confirmed' | 'reassigned' | 'cancelled';
  training12DecPresent: boolean;
  drill18DecPresent: boolean;
  rehearsal23DecPresent: boolean;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  verifiedMinutes: number;
  handoverNotes: string | null;
  createdAt: string;
}

export interface VolunteerCertificateRecord {
  id: string;
  verificationCode: string;
  volunteerApplicationId: string;
  recipientName: string;
  recipientEmail: string;
  certificateType: 'volunteer';
  verifiedHours: number;
  status: 'issued' | 'revoked';
  issuedBy: string;
  issuedAt: string;
  revokedAt: string | null;
  revokeReason: string | null;
}

// ==============================
// B. MARKETPLACE DATA TYPES
// ==============================
export interface StallBayRecord {
  id: string;
  stallCode: string;
  stallType: 'food' | 'retail' | 'creator' | 'sponsor_bay';
  sizeLabel: string;
  twoDayFeePaise: number;
  depositPaise: number;
  isPaidInventory: boolean;
  status: 'available' | 'allocated' | 'occupied' | 'closed';
}

export interface VendorApplicationRecord {
  id: string;
  editionId: string;
  applicantProfileId: string | null;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  stallType: 'food' | 'retail' | 'creator';
  productsSummary: string;
  powerRequirement: string;
  fssaiLicenseNo: string | null;
  docsStoragePath: string | null;
  staffNames: [string, string];
  accessibilityNeeds: string;
  loadInNotes: string;
  prohibitedGoodsAccepted: boolean;
  status: 'submitted' | 'under_review' | 'approved' | 'allocated' | 'declined' | 'withdrawn';
  declineReason: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StallAllocationRecord {
  id: string;
  stallId: string;
  stallCode: string;
  stallType: 'food' | 'retail' | 'creator' | 'sponsor_bay';
  vendorApplicationId: string | null;
  sponsorId: string | null;
  loadInSlot: string;
  handoverSlot: string;
  advanceInvoiceOrderId: string | null;
  advancePaiseDue: number;
  advancePaidPaise: number;
  balancePaiseDue: number;
  balancePaidPaise: number;
  depositPaise: number;
  depositLiabilityStatus: 'pending' | 'held_liability' | 'refund_approved' | 'refunded' | 'forfeited';
  damageNotes: string | null;
  credentials: Array<{
    id: string;
    staffName: string;
    tokenHash: string;
    qrPayloadPreview?: string;
    status: 'issued' | 'active' | 'revoked';
  }>;
  status: 'allocated' | 'deposit_paid' | 'settled' | 'handed_over' | 'cancelled';
  createdAt: string;
}

export interface PublicMarketplaceExhibitor {
  id: string;
  businessName: string;
  stallType: 'food' | 'retail' | 'creator';
  productsSummary: string;
  stallCode: string;
  sizeLabel: string;
}

// ==============================
// C. SPONSORS DATA TYPES
// ==============================
export type SponsorTier = 'presenting' | 'zone' | 'community' | 'in_kind' | 'host';
export type SponsorStatus =
  | 'prospect'
  | 'negotiation'
  | 'signed'
  | 'asset_approved'
  | 'published'
  | 'expired';

export interface SponsorRecord {
  id: string;
  editionId: string;
  displayName: string;
  legalName: string;
  tier: SponsorTier;
  approvedZoneId: string | null;
  websiteUrl: string;
  altText: string;
  displayOrder: number;
  status: SponsorStatus;
  isPublished: boolean;
  visibilityStartsAt: string | null;
  visibilityEndsAt: string | null;
  heroPlacementAgreed: boolean;
  lightLogoSrc: string | null;
  darkLogoSrc: string | null;
  rightsEvidence: string;
  assetApprovedBy: string | null;
  publishedApprovedBy: string | null;
  contractAmountPaise: number;
  clearedAmountPaise: number;
  dailyGuestCompCap: number;
  activationBays: string[];
  benefitsSummary: string;
  ownerName: string;
  leadSharingOptInSeparate: boolean;
  deliverables: Array<{
    id: string;
    title: string;
    status: 'pending' | 'scheduled' | 'delivered';
    evidenceNote: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface PublicSponsorWallItem {
  id: string;
  displayName: string;
  tier: SponsorTier;
  approvedZoneId: string | null;
  websiteUrl: string;
  altText: string;
  heroPlacementAgreed: boolean;
  lightLogoSrc: string | null;
  darkLogoSrc: string | null;
}

const DEFAULT_SHIFTS: ShiftSlot[] = [
  { id: 'shift-24-A', shiftCode: 'A', shiftDate: '2026-12-24', timeLabelIst: '24 Dec · Shift A (08:30–14:30 IST)' },
  { id: 'shift-24-B', shiftCode: 'B', shiftDate: '2026-12-24', timeLabelIst: '24 Dec · Shift B (14:00–20:00 IST)' },
  { id: 'shift-25-A', shiftCode: 'A', shiftDate: '2026-12-25', timeLabelIst: '25 Dec · Shift A (08:30–14:30 IST)' },
  { id: 'shift-25-B', shiftCode: 'B', shiftDate: '2026-12-25', timeLabelIst: '25 Dec · Shift B (14:00–20:00 IST)' },
];

function buildInitial24Bays(): StallBayRecord[] {
  const bays: StallBayRecord[] = [];
  for (let i = 1; i <= 6; i++) {
    bays.push({
      id: `food-0${i}`,
      stallCode: `F-0${i}`,
      stallType: 'food',
      sizeLabel: '3 × 3 m',
      twoDayFeePaise: 800000,
      depositPaise: 100000,
      isPaidInventory: true,
      status: 'available',
    });
  }
  for (let i = 1; i <= 8; i++) {
    bays.push({
      id: `retail-0${i}`,
      stallCode: `R-0${i}`,
      stallType: 'retail',
      sizeLabel: '3 × 2 m',
      twoDayFeePaise: 500000,
      depositPaise: 100000,
      isPaidInventory: true,
      status: 'available',
    });
  }
  for (let i = 1; i <= 6; i++) {
    bays.push({
      id: `creator-0${i}`,
      stallCode: `C-0${i}`,
      stallType: 'creator',
      sizeLabel: '2 × 2 m',
      twoDayFeePaise: 200000,
      depositPaise: 100000,
      isPaidInventory: true,
      status: 'available',
    });
  }
  for (let i = 1; i <= 4; i++) {
    bays.push({
      id: `sponsor-0${i}`,
      stallCode: `S-0${i}`,
      stallType: 'sponsor_bay',
      sizeLabel: '3 × 3 m',
      twoDayFeePaise: 0,
      depositPaise: 0,
      isPaidInventory: false,
      status: 'available',
    });
  }
  return bays;
}

interface OpsHarnessState {
  volunteers: VolunteerApplicationRecord[];
  resumeBlobs: Map<string, { fileName: string; bytesBase64: string }>;
  shifts: ShiftSlot[];
  assignments: VolunteerShiftAssignment[];
  certificates: VolunteerCertificateRecord[];
  milestoneDone: Set<string>;
  stalls: StallBayRecord[];
  vendors: VendorApplicationRecord[];
  vendorDocBlobs: Map<string, { fileName: string; bytesBase64: string }>;
  allocations: StallAllocationRecord[];
  sponsors: SponsorRecord[];
}

const globalWithOps = globalThis as typeof globalThis & {
  __sinverseOpsHarness?: OpsHarnessState;
};

export function getOpsHarnessStore(): OpsHarnessState {
  if (!globalWithOps.__sinverseOpsHarness) {
    globalWithOps.__sinverseOpsHarness = {
      volunteers: [],
      resumeBlobs: new Map(),
      shifts: DEFAULT_SHIFTS,
      assignments: [],
      certificates: [],
      milestoneDone: new Set(),
      stalls: buildInitial24Bays(),
      vendors: [],
      vendorDocBlobs: new Map(),
      allocations: [],
      sponsors: [],
    };
  }
  return globalWithOps.__sinverseOpsHarness;
}

export function resetOpsHarnessStore(): void {
  const s = getOpsHarnessStore();
  s.volunteers = [];
  s.resumeBlobs.clear();
  s.shifts = DEFAULT_SHIFTS;
  s.assignments = [];
  s.certificates = [];
  s.milestoneDone.clear();
  s.stalls = buildInitial24Bays();
  s.vendors = [];
  s.vendorDocBlobs.clear();
  s.allocations = [];
  s.sponsors = [];
}

// ====================================================
// A. DOOM ARMY FUNCTIONS
// ====================================================
export async function submitVolunteerWebApplication(params: {
  profileId: string | null;
  fullName: string;
  email: string;
  phone: string;
  institutionOrCourse: string;
  is18Plus: boolean;
  preferredPost1: string;
  preferredPost2: string;
  preferredShift: 'A' | 'B' | 'either';
  availableDates: Array<'2026-12-24' | '2026-12-25'>;
  training12DecAvailable: boolean;
  drill18DecAvailable: boolean;
  rehearsal23DecAvailable: boolean;
  skills: string;
  experience: string;
  resumeBytes: Uint8Array | null;
  resumeFileName: string | null;
}): Promise<{ ok: boolean; application?: VolunteerApplicationRecord; message: string }> {
  const email = params.email.trim().toLowerCase();
  const phone = params.phone.replaceAll(/\s+/g, '');
  if (!email || !phone || !params.fullName.trim()) {
    return { ok: false, message: 'Full name, email, and mobile phone are required.' };
  }

  let resumePath: string | null = null;
  if (params.resumeBytes) {
    const check = isValidPdfUpload(params.resumeBytes, 5 * 1024 * 1024);
    if (!check.ok) {
      return { ok: false, message: check.reason ?? 'Invalid PDF resume upload.' };
    }
    const store = getOpsHarnessStore();
    resumePath = `resumes/${crypto.randomUUID()}/${(params.resumeFileName || 'resume.pdf').replaceAll(/[^a-zA-Z0-9._-]/g, '_')}`;
    store.resumeBlobs.set(resumePath, {
      fileName: params.resumeFileName || 'resume.pdf',
      bytesBase64: Buffer.from(params.resumeBytes).toString('base64'),
    });
    // Best-effort upload to private 'resumes' Supabase storage bucket
    try {
      const admin = createSupabaseAdminClient();
      await admin.storage.from('resumes').upload(resumePath.replace('resumes/', ''), params.resumeBytes, {
        contentType: 'application/pdf',
        upsert: false,
      });
    } catch {
      // Non-fatal in E2E/sandbox mode
    }
  }

  const store = getOpsHarnessStore();
  const existing = store.volunteers.find((v) => v.email === email || v.phone === phone);
  if (existing) {
    return { ok: false, message: 'A volunteer application with this email or mobile number already exists.' };
  }

  const now = new Date().toISOString();
  const app: VolunteerApplicationRecord = {
    id: crypto.randomUUID(),
    editionId: EDITION_ID,
    profileId: params.profileId,
    fullName: params.fullName.trim(),
    email,
    phone,
    institutionOrCourse: params.institutionOrCourse.trim(),
    is18Plus: params.is18Plus,
    under18Flagged: !params.is18Plus,
    preferredPost1: params.preferredPost1,
    preferredPost2: params.preferredPost2,
    preferredShift: params.preferredShift,
    availableDates: params.availableDates,
    training12DecAvailable: params.training12DecAvailable,
    drill18DecAvailable: params.drill18DecAvailable,
    rehearsal23DecAvailable: params.rehearsal23DecAvailable,
    skills: params.skills.trim(),
    experience: params.experience.trim(),
    intakeChannel: 'web_form',
    emailReceivedAt: null,
    resumeStoragePath: resumePath,
    status: 'received',
    reviewNotes: !params.is18Plus ? 'Flagged under-18: guardian consent & adult supervisor required.' : null,
    callScheduledAt: null,
    acceptedByVolunteerAt: null,
    emergencyContact: null,
    createdAt: now,
    updatedAt: now,
  };
  store.volunteers.unshift(app);

  await queueTransactionalEmail({
    recipientProfileId: params.profileId,
    recipientEmail: email,
    templateKey: 'acknowledgement',
    locale: 'en',
    payload: {
      applicationId: app.id,
      note: 'Doom Army volunteer application recorded (deadline 28 Nov 2026).',
    },
  });

  return { ok: true, application: app, message: 'Doom Army volunteer application submitted.' };
}

export function importVolunteerEmailsCsv(csvText: string): {
  importedCount: number;
  skippedDuplicateCount: number;
  under18FlaggedCount: number;
} {
  const store = getOpsHarnessStore();
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let importedCount = 0;
  let skippedDuplicateCount = 0;
  let under18FlaggedCount = 0;

  // CSV format: full_name,email,phone,institution_or_course,is_18_plus,preferred_post_1,preferred_shift,email_received_at,skills
  for (const [idx, line] of lines.entries()) {
    if (idx === 0 && line.toLowerCase().startsWith('full_name,')) continue;
    const cols = line.split(',').map((c) => c.trim());
    if (cols.length < 3) continue;
    const [fullName, rawEmail, rawPhone, inst = '', is18Raw = 'true', post1 = 'entry-scanning', shiftRaw = 'either', receivedAt = '', skills = ''] = cols;
    const email = (rawEmail ?? '').toLowerCase();
    const phone = (rawPhone ?? '').replaceAll(/\s+/g, '');
    if (!email || !phone) continue;

    if (store.volunteers.some((v) => v.email === email || v.phone === phone)) {
      skippedDuplicateCount++;
      continue;
    }

    const is18Plus = is18Raw.toLowerCase() === 'true' || is18Raw === '1' || is18Raw.toLowerCase() === 'yes';
    if (!is18Plus) under18FlaggedCount++;

    const shiftPref: 'A' | 'B' | 'either' =
      shiftRaw === 'A' || shiftRaw === 'B' ? shiftRaw : 'either';

    const now = new Date().toISOString();
    store.volunteers.unshift({
      id: crypto.randomUUID(),
      editionId: EDITION_ID,
      profileId: null,
      fullName: fullName || email,
      email,
      phone,
      institutionOrCourse: inst,
      is18Plus,
      under18Flagged: !is18Plus,
      preferredPost1: post1 || 'entry-scanning',
      preferredPost2: 'info-accessibility',
      preferredShift: shiftPref,
      availableDates: ['2026-12-24', '2026-12-25'],
      training12DecAvailable: true,
      drill18DecAvailable: true,
      rehearsal23DecAvailable: true,
      skills,
      experience: 'Email application import',
      intakeChannel: 'email_import',
      emailReceivedAt: receivedAt || now,
      resumeStoragePath: `resumes/email-import/${email.replaceAll(/[^a-z0-9]/g, '_')}.pdf`,
      status: 'received',
      reviewNotes: !is18Plus ? 'Flagged under-18 during email CSV import.' : null,
      callScheduledAt: null,
      acceptedByVolunteerAt: null,
      emergencyContact: null,
      createdAt: now,
      updatedAt: now,
    });
    importedCount++;
  }

  return { importedCount, skippedDuplicateCount, under18FlaggedCount };
}

export async function getPrivateVolunteerResumeSignedUrl(params: {
  actorRoles: readonly string[];
  volunteerId: string;
}): Promise<{ ok: boolean; signedUrl?: string; message?: string }> {
  const allowed = params.actorRoles.some((r) =>
    ['super_admin', 'director', 'volunteer_lead', 'welfare_officer'].includes(r),
  );
  if (!allowed) {
    return { ok: false, message: 'Forbidden: only volunteer_lead or welfare_officer can access volunteer resumes.' };
  }

  const store = getOpsHarnessStore();
  const vol = store.volunteers.find((v) => v.id === params.volunteerId);
  if (!vol || !vol.resumeStoragePath) {
    return { ok: false, message: 'No resume stored for this volunteer.' };
  }

  try {
    const admin = createSupabaseAdminClient();
    const objectKey = vol.resumeStoragePath.replace(/^resumes\//, '');
    const { data } = await admin.storage.from('resumes').createSignedUrl(objectKey, 300);
    if (data?.signedUrl) {
      return { ok: true, signedUrl: data.signedUrl };
    }
  } catch {
    // Fallback ephemeral token URL in local harness when object is stored in memory
  }

  const exp = Date.now() + 300_000;
  const sig = crypto
    .createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || 'local-harness-sign')
    .update(`${vol.resumeStoragePath}:${exp}`)
    .digest('hex')
    .slice(0, 16);

  return {
    ok: true,
    signedUrl: `/api/ops/signed-resume?path=${encodeURIComponent(vol.resumeStoragePath)}&exp=${exp}&sig=${sig}`,
  };
}

export function assignVolunteerToShift(params: {
  volunteerApplicationId: string;
  shiftId: string;
  postId: string;
  isRelief?: boolean;
  overrideReason?: string;
}): { ok: boolean; assignment?: VolunteerShiftAssignment; message: string } {
  const store = getOpsHarnessStore();
  const vol = store.volunteers.find((v) => v.id === params.volunteerApplicationId);
  if (!vol) {
    return { ok: false, message: 'Volunteer record not found.' };
  }
  const shift = store.shifts.find((s) => s.id === params.shiftId);
  if (!shift) {
    return { ok: false, message: 'Shift slot not found.' };
  }

  if (ADULT_ONLY_VOLUNTEER_POST_IDS.has(params.postId) && !vol.is18Plus) {
    return {
      ok: false,
      message: `Adult-only policy: post "${params.postId}" requires a verified 18+ volunteer.`,
    };
  }

  const sameDayAssignments = store.assignments.filter((a) => {
    if (a.volunteerApplicationId !== vol.id || a.status === 'cancelled') return false;
    const otherShift = store.shifts.find((s) => s.id === a.shiftId);
    return otherShift?.shiftDate === shift.shiftDate;
  });

  if (sameDayAssignments.length > 0 && !params.overrideReason?.trim()) {
    return {
      ok: false,
      message: `One shift per person per day on ${shift.shiftDate}: provide an override reason to double-book.`,
    };
  }

  const assignment: VolunteerShiftAssignment = {
    id: crypto.randomUUID(),
    shiftId: shift.id,
    volunteerApplicationId: vol.id,
    postId: params.postId,
    isRelief: Boolean(params.isRelief),
    overrideReason: params.overrideReason?.trim() || null,
    status: 'assigned',
    training12DecPresent: false,
    drill18DecPresent: false,
    rehearsal23DecPresent: false,
    checkedInAt: null,
    checkedOutAt: null,
    verifiedMinutes: 0,
    handoverNotes: null,
    createdAt: new Date().toISOString(),
  };

  store.assignments.unshift(assignment);
  return { ok: true, assignment, message: 'Shift assignment saved.' };
}

export function computeShiftCoverageSummary() {
  const store = getOpsHarnessStore();
  return store.shifts.map((shift) => {
    const activeForShift = store.assignments.filter(
      (a) => a.shiftId === shift.id && a.status !== 'cancelled' && !a.isRelief,
    );
    const posts = SEED_VOLUNTEER_POSTS.map((p) => {
      const assignedCount = activeForShift.filter((a) => a.postId === p.id).length;
      return {
        postId: p.id,
        titleEn: p.titleEn,
        targetCount: p.count,
        assignedCount,
        gapCount: Math.max(0, p.count - assignedCount),
      };
    });
    const totalTarget = posts.reduce((acc, p) => acc + p.targetCount, 0); // 40
    const totalAssigned = posts.reduce((acc, p) => acc + p.assignedCount, 0);
    return {
      shift,
      totalTarget,
      totalAssigned,
      totalGap: Math.max(0, totalTarget - totalAssigned),
      posts,
    };
  });
}

export function issueVolunteerCertificate(params: {
  volunteerApplicationId: string;
  actorId: string;
}): { ok: boolean; certificate?: VolunteerCertificateRecord; message: string } {
  const store = getOpsHarnessStore();
  const vol = store.volunteers.find((v) => v.id === params.volunteerApplicationId);
  if (!vol) {
    return { ok: false, message: 'Volunteer not found.' };
  }

  const totalMinutes = store.assignments
    .filter((a) => a.volunteerApplicationId === vol.id && a.status !== 'cancelled')
    .reduce((sum, a) => sum + a.verifiedMinutes, 0);

  if (totalMinutes <= 0) {
    return { ok: false, message: 'Cannot issue certificate before verified service hours (> 0 mins) are logged.' };
  }

  // Revoke any previous issued certificate before reissuing cleanly
  const now = new Date().toISOString();
  for (const prev of store.certificates) {
    if (prev.volunteerApplicationId === vol.id && prev.status === 'issued') {
      prev.status = 'revoked';
      prev.revokedAt = now;
      prev.revokeReason = 'Reissued with updated hours';
    }
  }

  const verificationCode = `SINV-VOL-2026-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const cert: VolunteerCertificateRecord = {
    id: crypto.randomUUID(),
    verificationCode,
    volunteerApplicationId: vol.id,
    recipientName: vol.fullName,
    recipientEmail: vol.email,
    certificateType: 'volunteer',
    verifiedHours: Number((totalMinutes / 60).toFixed(1)),
    status: 'issued',
    issuedBy: params.actorId,
    issuedAt: now,
    revokedAt: null,
    revokeReason: null,
  };
  store.certificates.unshift(cert);
  return { ok: true, certificate: cert, message: `Issued certificate ${verificationCode}.` };
}

export function revokeVolunteerCertificate(params: {
  verificationCode: string;
  reason: string;
}): { ok: boolean; message: string } {
  const store = getOpsHarnessStore();
  const cert = store.certificates.find((c) => c.verificationCode === params.verificationCode);
  if (!cert) {
    return { ok: false, message: 'Certificate code not found.' };
  }
  cert.status = 'revoked';
  cert.revokedAt = new Date().toISOString();
  cert.revokeReason = params.reason.trim() || 'Revoked by Volunteer Lead';
  return { ok: true, message: `Certificate ${cert.verificationCode} revoked cleanly.` };
}

// ====================================================
// B. MARKETPLACE (24 BAYS) FUNCTIONS
// ====================================================
export async function submitVendorApplication(params: {
  applicantProfileId: string | null;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  stallType: 'food' | 'retail' | 'creator';
  productsSummary: string;
  powerRequirement: string;
  fssaiLicenseNo?: string | null;
  staffNames: [string, string];
  accessibilityNeeds: string;
  loadInNotes: string;
  prohibitedGoodsAccepted: boolean;
  docBytes: Uint8Array | null;
  docFileName: string | null;
}): Promise<{ ok: boolean; application?: VendorApplicationRecord; message: string }> {
  if (!params.prohibitedGoodsAccepted) {
    return {
      ok: false,
      message: 'You must accept the Prohibited Goods & Site Compliance clause (no counterfeit, gambling, alcohol, or vapes).',
    };
  }
  if (params.stallType === 'food' && !params.fssaiLicenseNo?.trim()) {
    return { ok: false, message: 'Food vendors must provide an FSSAI registration/license number.' };
  }

  let docPath: string | null = null;
  if (params.docBytes) {
    const check = isValidPdfUpload(params.docBytes, 5 * 1024 * 1024);
    if (!check.ok) {
      return { ok: false, message: check.reason ?? 'Invalid vendor document PDF.' };
    }
    const store = getOpsHarnessStore();
    docPath = `vendor-docs/${crypto.randomUUID()}/${(params.docFileName || 'vendor.pdf').replaceAll(/[^a-zA-Z0-9._-]/g, '_')}`;
    store.vendorDocBlobs.set(docPath, {
      fileName: params.docFileName || 'vendor.pdf',
      bytesBase64: Buffer.from(params.docBytes).toString('base64'),
    });
  }

  const now = new Date().toISOString();
  const app: VendorApplicationRecord = {
    id: crypto.randomUUID(),
    editionId: EDITION_ID,
    applicantProfileId: params.applicantProfileId,
    businessName: params.businessName.trim(),
    contactName: params.contactName.trim(),
    contactEmail: params.contactEmail.trim().toLowerCase(),
    contactPhone: params.contactPhone.trim(),
    stallType: params.stallType,
    productsSummary: params.productsSummary.trim(),
    powerRequirement: params.powerRequirement.trim() || 'Standard 5A',
    fssaiLicenseNo: params.fssaiLicenseNo?.trim() || null,
    docsStoragePath: docPath,
    staffNames: params.staffNames,
    accessibilityNeeds: params.accessibilityNeeds.trim(),
    loadInNotes: params.loadInNotes.trim(),
    prohibitedGoodsAccepted: true,
    status: 'submitted',
    declineReason: null,
    isPublished: false,
    createdAt: now,
    updatedAt: now,
  };

  getOpsHarnessStore().vendors.unshift(app);
  return { ok: true, application: app, message: 'Marketplace vendor application submitted for review.' };
}

export async function allocateBayToVendorOrSponsor(params: {
  stallId: string;
  vendorApplicationId?: string | null;
  sponsorId?: string | null;
  loadInSlot: string;
  handoverSlot: string;
  actorId: string;
}): Promise<{ ok: boolean; allocation?: StallAllocationRecord; message: string }> {
  const store = getOpsHarnessStore();
  const bay = store.stalls.find((b) => b.id === params.stallId);
  if (!bay) {
    return { ok: false, message: 'Selected bay does not exist.' };
  }
  if (bay.status !== 'available') {
    return { ok: false, message: `Bay ${bay.stallCode} is already ${bay.status}.` };
  }

  // HARD INVARIANT: Sponsor bays can NEVER be sold to commercial vendors!
  if ((bay.stallType === 'sponsor_bay' || !bay.isPaidInventory) && !params.sponsorId) {
    return {
      ok: false,
      message: `SPONSOR_BAY_PROTECTED: Bay ${bay.stallCode} is reserved for signed sponsors and cannot be sold twice or assigned to a vendor.`,
    };
  }

  let vendor: VendorApplicationRecord | undefined;
  if (params.vendorApplicationId) {
    vendor = store.vendors.find((v) => v.id === params.vendorApplicationId);
    if (!vendor) {
      return { ok: false, message: 'Vendor application not found.' };
    }
    if (vendor.status !== 'approved' && vendor.status !== 'allocated') {
      return { ok: false, message: 'Approve the vendor application before allocating a bay.' };
    }
    if (bay.stallType !== vendor.stallType) {
      return {
        ok: false,
        message: `Type mismatch: cannot place ${vendor.stallType} vendor in ${bay.stallType} bay ${bay.stallCode}.`,
      };
    }
  }

  const now = new Date().toISOString();
  const advanceDuePaise = Math.round(bay.twoDayFeePaise / 2);
  const balanceDuePaise = bay.twoDayFeePaise - advanceDuePaise;

  // Create 50% advance provider order via payment adapter ONLY if launch gates allow paid sales
  let advanceOrderId: string | null = null;
  if (advanceDuePaise > 0) {
    const gate = await getPaidLaunchGateState();
    if (gate.allowed) {
      const orderId = crypto.randomUUID();
      const prov = await razorpayAdapter.createOrder({
        orderId,
        amountPaise: advanceDuePaise,
        currency: 'INR',
        receipt: `stall_${bay.stallCode}_${orderId.slice(0, 8)}`,
        notes: { stall_id: bay.id, purpose: '50_percent_stall_advance' },
      });
      advanceOrderId = orderId;
      getPaymentsHarnessStore().orders.unshift({
        id: orderId,
        editionId: EDITION_ID,
        buyerProfileId: vendor?.applicantProfileId || params.actorId,
        buyerEmail: vendor?.contactEmail || 'vendor@sinverse.in',
        buyerName: vendor?.businessName || bay.stallCode,
        applicationId: vendor?.id || bay.id,
        reservationId: null,
        idempotencyKey: `stall_${bay.id}_${orderId}`,
        passTypeId: 'two_day',
        unitPricePaise: advanceDuePaise,
        quantity: 1,
        subtotalPaise: advanceDuePaise,
        discountPaise: 0,
        totalPaise: advanceDuePaise,
        currency: 'INR',
        paymentStatus: 'pending',
        providerOrderId: prov.providerOrderId,
        providerMode: prov.mode,
        checkoutKeyId: prov.checkoutKeyId,
        termsVersion: 1,
        termsAcceptedAt: now,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  const staffNames = vendor?.staffNames ?? ['Sponsor Rep 1', 'Sponsor Rep 2'];
  const credentials = staffNames
    .filter((n) => n.trim().length > 0)
    .slice(0, 2)
    .map((staffName) => {
      const tok = generateOpaqueTicketToken();
      return {
        id: crypto.randomUUID(),
        staffName: staffName.trim(),
        tokenHash: hashTicketToken(tok),
        qrPayloadPreview: buildOpaqueQrPayload(tok),
        status: 'issued' as const,
      };
    });

  const allocationId = crypto.randomUUID();
  const allocation: StallAllocationRecord = {
    id: allocationId,
    stallId: bay.id,
    stallCode: bay.stallCode,
    stallType: bay.stallType,
    vendorApplicationId: vendor?.id ?? null,
    sponsorId: params.sponsorId ?? null,
    loadInSlot: params.loadInSlot || '23 Dec · 16:00–19:00 IST',
    handoverSlot: params.handoverSlot || '26 Dec · 10:00–13:00 IST',
    advanceInvoiceOrderId: advanceOrderId,
    advancePaiseDue: advanceDuePaise,
    advancePaidPaise: 0,
    balancePaiseDue: balanceDuePaise,
    balancePaidPaise: 0,
    depositPaise: bay.depositPaise,
    depositLiabilityStatus: bay.depositPaise > 0 ? 'held_liability' : 'pending',
    damageNotes: null,
    credentials,
    status: 'allocated',
    createdAt: now,
  };

  bay.status = 'allocated';
  if (vendor) {
    vendor.status = 'allocated';
    vendor.isPublished = true;
    vendor.updatedAt = now;
  }

  store.allocations.unshift(allocation);

  // Track ₹1,000 refundable deposit STRICTLY as a restricted liability in the ledger, NEVER revenue!
  if (bay.depositPaise > 0) {
    getPaymentsHarnessStore().ledgerEntries.unshift({
      id: crypto.randomUUID(),
      editionId: EDITION_ID,
      entryType: 'deposit_liability',
      direction: 'credit',
      currency: 'INR',
      amountPaise: bay.depositPaise,
      isRestrictedLiability: true,
      referenceTable: 'vendor_deposits',
      referenceId: allocationId,
      description: `Refundable cleanup/compliance deposit for ${bay.stallCode} (${vendor?.businessName ?? 'Vendor'}) — liability, not revenue`,
      requestedBy: params.actorId,
      approvedBy: params.actorId,
      createdAt: now,
    });
  }

  return {
    ok: true,
    allocation,
    message: `Allocated bay ${bay.stallCode} with ${credentials.length} opaque exhibitor QR credential(s) and ₹${Math.round(bay.depositPaise / 100)} deposit liability recorded.`,
  };
}

export function refundVendorDepositLiability(params: {
  allocationId: string;
  actorId: string;
  damageNotes: string;
}): { ok: boolean; message: string } {
  const store = getOpsHarnessStore();
  const alloc = store.allocations.find((a) => a.id === params.allocationId);
  if (!alloc || alloc.depositPaise <= 0) {
    return { ok: false, message: 'No refundable deposit allocation found.' };
  }
  if (alloc.depositLiabilityStatus === 'refunded') {
    return { ok: false, message: 'Deposit has already been refunded.' };
  }

  const now = new Date().toISOString();
  alloc.depositLiabilityStatus = 'refunded';
  alloc.damageNotes = params.damageNotes.trim() || '26 Dec inspection passed cleanly.';
  alloc.status = 'handed_over';

  getPaymentsHarnessStore().ledgerEntries.unshift({
    id: crypto.randomUUID(),
    editionId: EDITION_ID,
    entryType: 'deposit_refund',
    direction: 'debit',
    currency: 'INR',
    amountPaise: alloc.depositPaise,
    isRestrictedLiability: true,
    referenceTable: 'vendor_deposits',
    referenceId: alloc.id,
    description: `Refunded ₹1,000 deposit liability after 26 Dec inspection for ${alloc.stallCode}`,
    requestedBy: params.actorId,
    approvedBy: params.actorId,
    createdAt: now,
  });

  return { ok: true, message: `Deposit liability refunded for ${alloc.stallCode}.` };
}

export function getPublicApprovedExhibitors(): PublicMarketplaceExhibitor[] {
  const store = getOpsHarnessStore();
  return store.vendors
    .filter((v) => v.isPublished && (v.status === 'approved' || v.status === 'allocated'))
    .map((v) => {
      const alloc = store.allocations.find((a) => a.vendorApplicationId === v.id);
      const bay = alloc ? store.stalls.find((s) => s.id === alloc.stallId) : null;
      const fallbackMeta = SEED_STALL_TYPES.find((t) => t.type === v.stallType);
      return {
        id: v.id,
        businessName: v.businessName,
        stallType: v.stallType,
        productsSummary: v.productsSummary,
        stallCode: bay?.stallCode ?? 'Pending Bay',
        sizeLabel: bay?.sizeLabel ?? fallbackMeta?.size ?? '',
      };
    });
}

// ====================================================
// C. SPONSORS CRM & STRICT PUBLIC WALL FUNCTIONS
// ====================================================
export function createOrUpdateSponsorCrm(params: {
  id?: string;
  displayName: string;
  legalName: string;
  tier: SponsorTier;
  approvedZoneId: string | null;
  websiteUrl: string;
  altText: string;
  contractAmountPaise: number;
  clearedAmountPaise: number;
  dailyGuestCompCap: number;
  activationBays: string[];
  benefitsSummary: string;
  ownerName: string;
  rightsEvidence: string;
  heroPlacementAgreed: boolean;
  visibilityStartsAt: string | null;
  visibilityEndsAt: string | null;
  lightLogoInput: string | null;
  darkLogoInput: string | null;
}): { ok: boolean; sponsor?: SponsorRecord; message: string } {
  if (!isValidHttpsUrl(params.websiteUrl)) {
    return { ok: false, message: 'Sponsor website must be a verified https:// URL.' };
  }

  let safeLightLogo: string | null = params.lightLogoInput?.trim() || null;
  if (safeLightLogo && safeLightLogo.toLowerCase().includes('<svg')) {
    const res = sanitizeSvgMarkup(safeLightLogo);
    if (!res.ok) return { ok: false, message: res.reason ?? 'Invalid light SVG logo.' };
    safeLightLogo = `data:image/svg+xml;utf8,${encodeURIComponent(res.sanitized)}`;
  }

  let safeDarkLogo: string | null = params.darkLogoInput?.trim() || null;
  if (safeDarkLogo && safeDarkLogo.toLowerCase().includes('<svg')) {
    const res = sanitizeSvgMarkup(safeDarkLogo);
    if (!res.ok) return { ok: false, message: res.reason ?? 'Invalid dark SVG logo.' };
    safeDarkLogo = `data:image/svg+xml;utf8,${encodeURIComponent(res.sanitized)}`;
  }

  const store = getOpsHarnessStore();
  // Enforce <= 10 sponsor guest comps per day total across all active sponsors
  const otherGuestsSum = store.sponsors
    .filter((s) => s.id !== params.id)
    .reduce((sum, s) => sum + s.dailyGuestCompCap, 0);
  if (otherGuestsSum + params.dailyGuestCompCap > MAX_SPONSOR_GUEST_COMP_PER_DAY) {
    return {
      ok: false,
      message: `Sponsor guest limit exceeded: max ${MAX_SPONSOR_GUEST_COMP_PER_DAY}/day across all sponsors (${otherGuestsSum} already allocated).`,
    };
  }

  const now = new Date().toISOString();
  const existing = params.id ? store.sponsors.find((s) => s.id === params.id) : undefined;
  if (existing) {
    existing.displayName = params.displayName.trim();
    existing.legalName = params.legalName.trim();
    existing.tier = params.tier;
    existing.approvedZoneId = params.approvedZoneId || null;
    existing.websiteUrl = params.websiteUrl.trim();
    existing.altText = params.altText.trim() || `${params.displayName} logo`;
    existing.contractAmountPaise = params.contractAmountPaise;
    existing.clearedAmountPaise = params.clearedAmountPaise;
    existing.dailyGuestCompCap = params.dailyGuestCompCap;
    existing.activationBays = params.activationBays;
    existing.benefitsSummary = params.benefitsSummary.trim();
    existing.ownerName = params.ownerName.trim();
    existing.rightsEvidence = params.rightsEvidence.trim();
    existing.heroPlacementAgreed = params.heroPlacementAgreed;
    existing.visibilityStartsAt = params.visibilityStartsAt;
    existing.visibilityEndsAt = params.visibilityEndsAt;
    existing.lightLogoSrc = safeLightLogo;
    existing.darkLogoSrc = safeDarkLogo;
    existing.updatedAt = now;
    return { ok: true, sponsor: existing, message: 'Sponsor CRM record updated.' };
  }

  const sponsor: SponsorRecord = {
    id: crypto.randomUUID(),
    editionId: EDITION_ID,
    displayName: params.displayName.trim(),
    legalName: params.legalName.trim(),
    tier: params.tier,
    approvedZoneId: params.approvedZoneId || null,
    websiteUrl: params.websiteUrl.trim(),
    altText: params.altText.trim() || `${params.displayName} official logo`,
    displayOrder: store.sponsors.length + 1,
    status: params.clearedAmountPaise > 0 ? 'signed' : 'prospect',
    isPublished: false,
    visibilityStartsAt: params.visibilityStartsAt,
    visibilityEndsAt: params.visibilityEndsAt,
    heroPlacementAgreed: params.heroPlacementAgreed,
    lightLogoSrc: safeLightLogo,
    darkLogoSrc: safeDarkLogo,
    rightsEvidence: params.rightsEvidence.trim(),
    assetApprovedBy: null,
    publishedApprovedBy: null,
    contractAmountPaise: params.contractAmountPaise,
    clearedAmountPaise: params.clearedAmountPaise,
    dailyGuestCompCap: params.dailyGuestCompCap,
    activationBays: params.activationBays,
    benefitsSummary: params.benefitsSummary.trim(),
    ownerName: params.ownerName.trim() || 'Sponsor Lead',
    leadSharingOptInSeparate: false,
    deliverables: [
      {
        id: crypto.randomUUID(),
        title: `${params.tier.toUpperCase()} stage acknowledgement & festival wall`,
        status: 'scheduled',
        evidenceNote: '',
      },
      {
        id: crypto.randomUUID(),
        title: 'Post-event sponsor impact report',
        status: 'pending',
        evidenceNote: '',
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  store.sponsors.unshift(sponsor);
  return { ok: true, sponsor, message: 'Sponsor added to CRM pipeline.' };
}

export function transitionSponsorPublish(params: {
  sponsorId: string;
  nextStatus: SponsorStatus;
  actorId: string;
  actorRoles: readonly string[];
}): { ok: boolean; message: string } {
  const canSignOff = params.actorRoles.some((r) =>
    ['super_admin', 'director', 'sponsor_vendor_manager'].includes(r),
  );
  if (!canSignOff) {
    return {
      ok: false,
      message: 'Only Director or Sponsor/Vendor Manager can approve assets or publish sponsors.',
    };
  }

  const store = getOpsHarnessStore();
  const sp = store.sponsors.find((s) => s.id === params.sponsorId);
  if (!sp) return { ok: false, message: 'Sponsor not found.' };

  if (params.nextStatus === 'asset_approved' || params.nextStatus === 'published') {
    if (!sp.rightsEvidence.trim() || (!sp.lightLogoSrc && !sp.darkLogoSrc)) {
      return {
        ok: false,
        message: 'Publishing blocked: light/dark approved logo asset and rights evidence are required first.',
      };
    }
    sp.assetApprovedBy = sp.assetApprovedBy ?? params.actorId;
  }

  if (params.nextStatus === 'published') {
    if (sp.status !== 'asset_approved' && sp.status !== 'signed') {
      return { ok: false, message: 'Sponsor must reach asset_approved or signed before publishing.' };
    }
    sp.isPublished = true;
    sp.publishedApprovedBy = params.actorId;
  } else if (params.nextStatus === 'expired' || params.nextStatus === 'prospect' || params.nextStatus === 'negotiation') {
    sp.isPublished = false;
  }

  sp.status = params.nextStatus;
  sp.updatedAt = new Date().toISOString();
  return { ok: true, message: `Sponsor "${sp.displayName}" moved to ${params.nextStatus}.` };
}

/**
 * Strictly non-sensitive public wall query: omits contract_amount, legal_name, owner, private docs,
 * unpublished statuses, and any record outside its [visibilityStartsAt, visibilityEndsAt] window!
 */
export function getPublicPublishedSponsorWall(nowMs: number = Date.now()): PublicSponsorWallItem[] {
  const store = getOpsHarnessStore();
  return store.sponsors
    .filter((s) => {
      if (s.status !== 'published' || !s.isPublished) return false;
      if (s.visibilityStartsAt && Date.parse(s.visibilityStartsAt) > nowMs) return false;
      if (s.visibilityEndsAt && Date.parse(s.visibilityEndsAt) < nowMs) return false;
      return true;
    })
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((s) => ({
      id: s.id,
      displayName: s.displayName,
      tier: s.tier,
      approvedZoneId: s.approvedZoneId,
      websiteUrl: s.websiteUrl,
      altText: s.altText,
      heroPlacementAgreed: s.heroPlacementAgreed,
      lightLogoSrc: s.lightLogoSrc,
      darkLogoSrc: s.darkLogoSrc,
    }));
}

export function generatePostEventSponsorReport(sponsorId: string) {
  const store = getOpsHarnessStore();
  const sp = store.sponsors.find((s) => s.id === sponsorId);
  if (!sp) return null;
  const deliveredCount = sp.deliverables.filter((d) => d.status === 'delivered').length;
  const allocatedBaysCount = store.allocations.filter((a) => a.sponsorId === sp.id).length;

  return {
    sponsorDisplayName: sp.displayName,
    tier: sp.tier,
    generatedAt: new Date().toISOString(),
    attendeeDataShared: false, // Strict privacy policy: zero attendee PII shared
    deliveredCount,
    totalDeliverables: sp.deliverables.length,
    allocatedBaysCount,
    verifiedGateCheckinsObserved: getPaymentsHarnessStore().tickets.filter((t) => t.status === 'used').length,
    summaryNote: 'Derived exclusively from verified deliverable records and anonymized gate counts (zero PII exported).',
  };
}

export { DOOM_ARMY_MILESTONES };
