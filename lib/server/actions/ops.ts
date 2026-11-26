'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedActor, requireRole, requireUser } from '@/lib/server/authz';
import { enforceRateLimit } from '@/lib/server/rate-limit';
import {
  allocateBayToVendorOrSponsor,
  assignVolunteerToShift,
  createOrUpdateSponsorCrm,
  getOpsHarnessStore,
  getPrivateVolunteerResumeSignedUrl,
  importVolunteerEmailsCsv,
  issueVolunteerCertificate,
  refundVendorDepositLiability,
  revokeVolunteerCertificate,
  submitVendorApplication,
  submitVolunteerWebApplication,
  transitionSponsorPublish,
  type SponsorStatus,
  type SponsorTier,
  type VolunteerStatus,
} from '@/lib/server/ops-store';
import { getActiveFeatureFlags } from '@/lib/server/data/public';

export async function submitVolunteerWebFormAction(formData: FormData): Promise<{
  ok: boolean;
  message: string;
}> {
  const flags = await getActiveFeatureFlags();
  if (!flags.volunteer_web_intake_enabled) {
    return {
      ok: false,
      message: 'Web volunteer intake is currently disabled; apply via ceo@sintechnologies.in.',
    };
  }

  const actor = await getAuthenticatedActor();
  const rl = await enforceRateLimit(
    `volunteer_apply:${actor?.id ?? formData.get('email') ?? 'anon'}`,
    10,
    300,
    crypto.randomUUID(),
  );
  if (!rl.allowed) {
    return { ok: false, message: 'Too many requests. Please try again later.' };
  }

  const file = formData.get('resumePdf') as File | null;
  let resumeBytes: Uint8Array | null = null;
  let resumeFileName: string | null = null;
  if (file && file.size > 0) {
    resumeBytes = new Uint8Array(await file.arrayBuffer());
    resumeFileName = file.name;
  }

  const availableDates: Array<'2026-12-24' | '2026-12-25'> = [];
  if (formData.get('avail24') === 'on') availableDates.push('2026-12-24');
  if (formData.get('avail25') === 'on') availableDates.push('2026-12-25');
  if (availableDates.length === 0) availableDates.push('2026-12-24', '2026-12-25');

  const res = await submitVolunteerWebApplication({
    profileId: actor?.id ?? null,
    fullName: String(formData.get('fullName') ?? ''),
    email: String(formData.get('email') ?? ''),
    phone: String(formData.get('phone') ?? ''),
    institutionOrCourse: String(formData.get('institutionOrCourse') ?? ''),
    is18Plus: formData.get('is18Plus') === 'yes',
    preferredPost1: String(formData.get('preferredPost1') ?? 'entry-scanning'),
    preferredPost2: String(formData.get('preferredPost2') ?? 'info-accessibility'),
    preferredShift: (String(formData.get('preferredShift') ?? 'either') as 'A' | 'B' | 'either'),
    availableDates,
    training12DecAvailable: formData.get('training12Dec') === 'on',
    drill18DecAvailable: formData.get('drill18Dec') === 'on',
    rehearsal23DecAvailable: formData.get('rehearsal23Dec') === 'on',
    skills: String(formData.get('skills') ?? ''),
    experience: String(formData.get('experience') ?? ''),
    resumeBytes,
    resumeFileName,
  });

  revalidatePath('/doom-army');
  revalidatePath('/doom-army/apply');
  revalidatePath('/admin/volunteers');
  return { ok: res.ok, message: res.message };
}

export async function importVolunteerCsvAction(csvText: string): Promise<{
  ok: boolean;
  message: string;
}> {
  await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const summary = importVolunteerEmailsCsv(csvText);
  revalidatePath('/admin/volunteers');
  return {
    ok: true,
    message: `Imported ${summary.importedCount} email volunteer(s); skipped ${summary.skippedDuplicateCount} duplicate(s); flagged ${summary.under18FlaggedCount} under-18.`,
  };
}

export async function updateVolunteerPipelineAction(params: {
  volunteerId: string;
  status: VolunteerStatus;
  reviewNotes?: string;
  callScheduledAt?: string | null;
}): Promise<{ ok: boolean; message: string }> {
  await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const store = getOpsHarnessStore();
  const vol = store.volunteers.find((v) => v.id === params.volunteerId);
  if (!vol) return { ok: false, message: 'Volunteer not found.' };
  vol.status = params.status;
  if (params.reviewNotes !== undefined) vol.reviewNotes = params.reviewNotes;
  if (params.callScheduledAt !== undefined) vol.callScheduledAt = params.callScheduledAt;
  vol.updatedAt = new Date().toISOString();
  revalidatePath('/admin/volunteers');
  return { ok: true, message: `Updated ${vol.fullName} -> ${vol.status}.` };
}

export async function acceptVolunteerShiftAssignmentAction(params: {
  volunteerId: string;
  emergencyName: string;
  emergencyRelationship: string;
  emergencyPhone: string;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireUser();
  const store = getOpsHarnessStore();
  const vol = store.volunteers.find(
    (v) => v.id === params.volunteerId && (v.profileId === actor.id || v.email === actor.email),
  );
  if (!vol) return { ok: false, message: 'Volunteer record not found for your account.' };
  if (vol.status !== 'selected' && vol.status !== 'reserve') {
    return { ok: false, message: 'Emergency contacts are only collected after selection.' };
  }
  vol.acceptedByVolunteerAt = new Date().toISOString();
  vol.emergencyContact = {
    contactName: params.emergencyName.trim(),
    relationship: params.emergencyRelationship.trim(),
    contactPhone: params.emergencyPhone.trim(),
  };
  revalidatePath('/dashboard');
  revalidatePath('/admin/volunteers');
  return { ok: true, message: 'Volunteer assignment accepted & emergency contact securely recorded.' };
}

export async function getVolunteerResumeLinkAction(volunteerId: string) {
  const actor = await requireRole(['super_admin', 'director', 'volunteer_lead', 'welfare_officer'], {
    requireMfa: true,
  });
  return getPrivateVolunteerResumeSignedUrl({ actorRoles: actor.roles, volunteerId });
}

export async function assignVolunteerShiftAction(params: {
  volunteerApplicationId: string;
  shiftId: string;
  postId: string;
  isRelief?: boolean;
  overrideReason?: string;
}) {
  await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const res = assignVolunteerToShift(params);
  revalidatePath('/admin/volunteers');
  return res;
}

export async function logVolunteerAttendanceAction(params: {
  assignmentId: string;
  training12Dec?: boolean;
  drill18Dec?: boolean;
  rehearsal23Dec?: boolean;
  verifiedMinutes: number;
  handoverNotes?: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const store = getOpsHarnessStore();
  const a = store.assignments.find((x) => x.id === params.assignmentId);
  if (!a) return { ok: false, message: 'Shift assignment not found.' };
  if (params.training12Dec !== undefined) a.training12DecPresent = params.training12Dec;
  if (params.drill18Dec !== undefined) a.drill18DecPresent = params.drill18Dec;
  if (params.rehearsal23Dec !== undefined) a.rehearsal23DecPresent = params.rehearsal23Dec;
  a.verifiedMinutes = Math.max(0, Math.round(params.verifiedMinutes));
  if (params.handoverNotes !== undefined) a.handoverNotes = params.handoverNotes;
  revalidatePath('/admin/volunteers');
  return { ok: true, message: 'Attendance, verified minutes & 14:00–14:30 handover log updated.' };
}

export async function issueVolunteerCertificateAction(volunteerApplicationId: string) {
  const actor = await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const res = issueVolunteerCertificate({ volunteerApplicationId, actorId: actor.id });
  revalidatePath('/admin/volunteers');
  return res;
}

export async function revokeVolunteerCertificateAction(verificationCode: string, reason: string) {
  await requireRole(['super_admin', 'director', 'volunteer_lead'], { requireMfa: true });
  const res = revokeVolunteerCertificate({ verificationCode, reason });
  revalidatePath('/admin/volunteers');
  revalidatePath(`/verify/${verificationCode}`);
  return res;
}

// ====================================================
// B. MARKETPLACE SERVER ACTIONS
// ====================================================
export async function submitVendorApplicationAction(formData: FormData): Promise<{
  ok: boolean;
  message: string;
}> {
  const actor = await getAuthenticatedActor();
  const file = formData.get('vendorDoc') as File | null;
  let docBytes: Uint8Array | null = null;
  let docFileName: string | null = null;
  if (file && file.size > 0) {
    docBytes = new Uint8Array(await file.arrayBuffer());
    docFileName = file.name;
  }

  const res = await submitVendorApplication({
    applicantProfileId: actor?.id ?? null,
    businessName: String(formData.get('businessName') ?? ''),
    contactName: String(formData.get('contactName') ?? ''),
    contactEmail: String(formData.get('contactEmail') ?? ''),
    contactPhone: String(formData.get('contactPhone') ?? ''),
    stallType: (String(formData.get('stallType') ?? 'creator') as 'food' | 'retail' | 'creator'),
    productsSummary: String(formData.get('productsSummary') ?? ''),
    powerRequirement: String(formData.get('powerRequirement') ?? 'Standard 5A'),
    fssaiLicenseNo: String(formData.get('fssaiLicenseNo') ?? '') || null,
    staffNames: [
      String(formData.get('staff1') ?? 'Staff Member 1'),
      String(formData.get('staff2') ?? 'Staff Member 2'),
    ],
    accessibilityNeeds: String(formData.get('accessibilityNeeds') ?? ''),
    loadInNotes: String(formData.get('loadInNotes') ?? ''),
    prohibitedGoodsAccepted: formData.get('prohibitedAccepted') === 'on',
    docBytes,
    docFileName,
  });

  revalidatePath('/marketplace');
  revalidatePath('/admin/marketplace');
  return { ok: res.ok, message: res.message };
}

export async function reviewVendorApplicationAction(params: {
  vendorId: string;
  decision: 'approved' | 'declined';
  declineReason?: string;
}): Promise<{ ok: boolean; message: string }> {
  await requireRole(['super_admin', 'director', 'sponsor_vendor_manager'], { requireMfa: true });
  const store = getOpsHarnessStore();
  const v = store.vendors.find((x) => x.id === params.vendorId);
  if (!v) return { ok: false, message: 'Vendor not found.' };
  v.status = params.decision;
  v.declineReason = params.decision === 'declined' ? params.declineReason || 'Does not meet guidelines' : null;
  if (params.decision === 'declined') v.isPublished = false;
  v.updatedAt = new Date().toISOString();
  revalidatePath('/marketplace');
  revalidatePath('/admin/marketplace');
  return { ok: true, message: `${v.businessName} marked ${v.status}.` };
}

export async function allocateMarketplaceBayAction(params: {
  stallId: string;
  vendorApplicationId?: string | null;
  sponsorId?: string | null;
  loadInSlot: string;
  handoverSlot: string;
}) {
  const actor = await requireRole(['super_admin', 'director', 'sponsor_vendor_manager'], {
    requireMfa: true,
  });
  const res = await allocateBayToVendorOrSponsor({ ...params, actorId: actor.id });
  revalidatePath('/marketplace');
  revalidatePath('/admin/marketplace');
  revalidatePath('/admin/finance');
  return res;
}

export async function refundVendorDepositAction(params: {
  allocationId: string;
  damageNotes: string;
}) {
  const actor = await requireRole(['super_admin', 'director', 'sponsor_vendor_manager', 'finance'], {
    requireMfa: true,
  });
  const res = refundVendorDepositLiability({ ...params, actorId: actor.id });
  revalidatePath('/admin/marketplace');
  revalidatePath('/admin/finance');
  return res;
}

// ====================================================
// C. SPONSORS CRM SERVER ACTIONS
// ====================================================
export async function saveSponsorCrmAction(params: {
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
}) {
  await requireRole(['super_admin', 'director', 'sponsor_vendor_manager'], { requireMfa: true });
  const res = createOrUpdateSponsorCrm(params);
  revalidatePath('/sponsors');
  revalidatePath('/admin/sponsors');
  return res;
}

export async function transitionSponsorStatusAction(params: {
  sponsorId: string;
  nextStatus: SponsorStatus;
}) {
  const actor = await requireRole(['super_admin', 'director', 'sponsor_vendor_manager'], {
    requireMfa: true,
  });
  const res = transitionSponsorPublish({
    sponsorId: params.sponsorId,
    nextStatus: params.nextStatus,
    actorId: actor.id,
    actorRoles: actor.roles,
  });
  revalidatePath('/sponsors');
  revalidatePath('/admin/sponsors');
  revalidatePath('/worlds/[slug]', 'page');
  return res;
}
