import { beforeEach, describe, expect, it } from 'vitest';
import {
  allocateBayToVendorOrSponsor,
  assignVolunteerToShift,
  computeShiftCoverageSummary,
  createOrUpdateSponsorCrm,
  generatePostEventSponsorReport,
  getOpsHarnessStore,
  getPrivateVolunteerResumeSignedUrl,
  getPublicApprovedExhibitors,
  getPublicPublishedSponsorWall,
  importVolunteerEmailsCsv,
  issueVolunteerCertificate,
  refundVendorDepositLiability,
  resetOpsHarnessStore,
  revokeVolunteerCertificate,
  submitVendorApplication,
  submitVolunteerWebApplication,
  transitionSponsorPublish,
} from '@/lib/server/ops-store';
import { getPaymentsHarnessStore, resetPaymentsHarnessStore } from '@/lib/server/payments-store';
import { setHarnessPaidLaunchGateOverride } from '@/lib/payments/gates';
import { isValidPdfUpload, sanitizeSvgMarkup } from '@/lib/domain/ops-rules';

describe('Prompt 9 Doom Army, Marketplace 24 Bays & Sponsors CRM Acceptance', () => {
  beforeEach(() => {
    resetOpsHarnessStore();
    resetPaymentsHarnessStore();
    setHarnessPaidLaunchGateOverride(null);
  });

  it('Doom Army: dedupes CSV email imports, flags minors, enforces adult posts & 1-shift/day, secures resume URLs, and verifies/revokes certificates', async () => {
    // 1. Magic-byte PDF check rejects spoofed executable renamed .pdf
    const fakeExe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x00]); // MZ header
    expect(isValidPdfUpload(fakeExe).ok).toBe(false);

    const realPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj');
    const webRes = await submitVolunteerWebApplication({
      profileId: 'vol-user-1',
      fullName: 'Ananya Sharma',
      email: 'ananya.vol@school.edu.in',
      phone: '9829000001',
      institutionOrCourse: 'Class 11 Science',
      is18Plus: false,
      preferredPost1: 'entry-scanning',
      preferredPost2: 'info-accessibility',
      preferredShift: 'A',
      availableDates: ['2026-12-24', '2026-12-25'],
      training12DecAvailable: true,
      drill18DecAvailable: true,
      rehearsal23DecAvailable: true,
      skills: 'Hindi/English desk ops',
      experience: 'School fair',
      resumeBytes: realPdf,
      resumeFileName: 'ananya.pdf',
    });
    expect(webRes.ok).toBe(true);
    expect(webRes.application?.under18Flagged).toBe(true);

    // 2. CSV import dedupes duplicate phone/email and imports unique adult
    const csvSummary = importVolunteerEmailsCsv(
      [
        'full_name,email,phone,institution_or_course,is_18_plus,preferred_post_1,preferred_shift,email_received_at,skills',
        'Dup Email,ananya.vol@school.edu.in,9999999999,X,true,entry-scanning,A,2026-11-26T08:00:00Z,Desk',
        'Dup Phone,newemail@college.in,9829000001,X,true,entry-scanning,A,2026-11-26T08:00:00Z,Desk',
        'Vikram Adult,vikram.vol@mbm.ac.in,9829000002,MBM BTech,true,esports-rooms,B,2026-11-25T10:30:00Z,Esports',
      ].join('\n'),
    );
    expect(csvSummary.importedCount).toBe(1);
    expect(csvSummary.skippedDuplicateCount).toBe(2);

    // 3. Resume signed URL denied for unrelated role, granted for volunteer_lead
    const deniedUrl = await getPrivateVolunteerResumeSignedUrl({
      actorRoles: ['judge'],
      volunteerId: webRes.application!.id,
    });
    expect(deniedUrl.ok).toBe(false);

    const leadUrl = await getPrivateVolunteerResumeSignedUrl({
      actorRoles: ['volunteer_lead'],
      volunteerId: webRes.application!.id,
    });
    expect(leadUrl.ok).toBe(true);
    expect(leadUrl.signedUrl).toContain('/api/ops/signed-resume');

    // 4. Adult-only enforcement + 1-shift/day + coverage check
    const under18Esports = assignVolunteerToShift({
      volunteerApplicationId: webRes.application!.id,
      shiftId: 'shift-24-A',
      postId: 'esports-rooms',
    });
    expect(under18Esports.ok).toBe(false);

    const a1 = assignVolunteerToShift({
      volunteerApplicationId: webRes.application!.id,
      shiftId: 'shift-24-A',
      postId: 'entry-scanning',
    });
    expect(a1.ok).toBe(true);

    const doubleWithoutReason = assignVolunteerToShift({
      volunteerApplicationId: webRes.application!.id,
      shiftId: 'shift-24-B',
      postId: 'info-accessibility',
    });
    expect(doubleWithoutReason.ok).toBe(false);

    const doubleWithOverride = assignVolunteerToShift({
      volunteerApplicationId: webRes.application!.id,
      shiftId: 'shift-24-B',
      postId: 'info-accessibility',
      overrideReason: 'Emergency shortage approved by director',
    });
    expect(doubleWithOverride.ok).toBe(true);

    const coverage = computeShiftCoverageSummary();
    const shift24ACov = coverage.find((c) => c.shift.id === 'shift-24-A')!;
    expect(shift24ACov.totalTarget).toBe(40);
    expect(shift24ACov.totalAssigned).toBe(1);
    expect(shift24ACov.totalGap).toBe(39);

    // 5. Verified hours -> issue certificate -> revoke
    getOpsHarnessStore().assignments[0]!.verifiedMinutes = 360;
    const certRes = issueVolunteerCertificate({
      volunteerApplicationId: webRes.application!.id,
      actorId: 'vol-lead-1',
    });
    expect(certRes.ok).toBe(true);
    expect(certRes.certificate?.verifiedHours).toBe(6);

    const revRes = revokeVolunteerCertificate({
      verificationCode: certRes.certificate!.verificationCode,
      reason: 'Correction reissued',
    });
    expect(revRes.ok).toBe(true);
    expect(getOpsHarnessStore().certificates[0]?.status).toBe('revoked');
  });

  it('Marketplace: protects sponsor bays from sale, tracks ₹1,000 deposit as liability (never revenue), and hides unapproved vendors', async () => {
    const vendorRes = await submitVendorApplication({
      applicantProfileId: 'vendor-u-1',
      businessName: 'Jodhpur Zine Press',
      contactName: 'Meera Joshi',
      contactEmail: 'meera@zinepress.in',
      contactPhone: '9828000011',
      stallType: 'creator',
      productsSummary: 'Original indie comics & posters',
      powerRequirement: '5A',
      staffNames: ['Meera Joshi', 'Aryan Jain'],
      accessibilityNeeds: 'Ground floor',
      loadInNotes: 'Small hatch car',
      prohibitedGoodsAccepted: true,
      docBytes: Buffer.from('%PDF-1.4\n%ID'),
      docFileName: 'id.pdf',
    });
    expect(vendorRes.ok).toBe(true);

    // Before approval: hidden from public marketplace
    expect(getPublicApprovedExhibitors()).toHaveLength(0);

    // Approve vendor -> try allocating Sponsor Bay S-01 -> MUST BE REJECTED
    vendorRes.application!.status = 'approved';
    const sponsorBayAttempt = await allocateBayToVendorOrSponsor({
      stallId: 'sponsor-01',
      vendorApplicationId: vendorRes.application!.id,
      loadInSlot: '23 Dec 16:00',
      handoverSlot: '26 Dec 10:00',
      actorId: 'mgr-1',
    });
    expect(sponsorBayAttempt.ok).toBe(false);
    expect(sponsorBayAttempt.message).toContain('SPONSOR_BAY_PROTECTED');

    // Allocate Creator Bay C-01 -> issues 2 opaque staff QR credentials + ₹1,000 deposit LIABILITY
    const creatorBayAlloc = await allocateBayToVendorOrSponsor({
      stallId: 'creator-01',
      vendorApplicationId: vendorRes.application!.id,
      loadInSlot: '23 Dec 16:00',
      handoverSlot: '26 Dec 10:00',
      actorId: 'mgr-1',
    });
    expect(creatorBayAlloc.ok).toBe(true);
    expect(creatorBayAlloc.allocation?.credentials).toHaveLength(2);

    const ledger = getPaymentsHarnessStore().ledgerEntries;
    expect(ledger).toHaveLength(1);
    expect(ledger[0]?.entryType).toBe('deposit_liability');
    expect(ledger[0]?.isRestrictedLiability).toBe(true);
    expect(ledger[0]?.amountPaise).toBe(100000);

    // Public directory shows approved exhibitor ONLY (without contact phone/email)
    const pub = getPublicApprovedExhibitors();
    expect(pub).toHaveLength(1);
    expect(pub[0]?.stallCode).toBe('C-01');
    expect(pub[0]).not.toHaveProperty('contactEmail');

    // Refund deposit liability on 26 Dec inspection
    const depRef = refundVendorDepositLiability({
      allocationId: creatorBayAlloc.allocation!.id,
      actorId: 'mgr-1',
      damageNotes: 'Clean bay inspection',
    });
    expect(depRef.ok).toBe(true);
    expect(getPaymentsHarnessStore().ledgerEntries[0]?.entryType).toBe('deposit_refund');
  });

  it('Sponsors: sanitizes SVG logos, enforces guest caps, blocks unapproved publish, auto-hides expired logos, and builds PII-free report', () => {
    // XSS SVG rejected
    expect(sanitizeSvgMarkup('<svg><script>alert(1)</script></svg>').ok).toBe(false);

    const safeSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40"><rect width="100" height="40"/></svg>';

    // Guest cap > 10 rejected
    const overGuest = createOrUpdateSponsorCrm({
      displayName: 'OverCap Corp',
      legalName: 'OverCap Pvt Ltd',
      tier: 'presenting',
      approvedZoneId: null,
      websiteUrl: 'https://overcap.in',
      altText: 'OverCap',
      contractAmountPaise: 15000000,
      clearedAmountPaise: 7500000,
      dailyGuestCompCap: 12,
      activationBays: ['sponsor-01'],
      benefitsSummary: 'Presenting',
      ownerName: 'Lead',
      rightsEvidence: 'MoU-01',
      heroPlacementAgreed: true,
      visibilityStartsAt: null,
      visibilityEndsAt: null,
      lightLogoInput: safeSvg,
      darkLogoInput: safeSvg,
    });
    expect(overGuest.ok).toBe(false);

    // Valid zone sponsor created -> hidden from public wall until asset_approved + published
    const spRes = createOrUpdateSponsorCrm({
      displayName: 'Thar Robotics',
      legalName: 'Thar Robotics LLP (Private)',
      tier: 'zone',
      approvedZoneId: 'nidavellir-robotics',
      websiteUrl: 'https://tharrobotics.in',
      altText: 'Thar Robotics wordmark',
      contractAmountPaise: 10000000,
      clearedAmountPaise: 5000000,
      dailyGuestCompCap: 5,
      activationBays: ['sponsor-03'],
      benefitsSummary: 'Zone partner',
      ownerName: 'Sponsor Lead',
      rightsEvidence: 'Signed MoU SP-2026-02',
      heroPlacementAgreed: false,
      visibilityStartsAt: null,
      visibilityEndsAt: '2027-01-31T00:00:00.000Z',
      lightLogoInput: safeSvg,
      darkLogoInput: safeSvg,
    });
    expect(spRes.ok).toBe(true);
    expect(getPublicPublishedSponsorWall()).toHaveLength(0);

    // Approve asset + publish by sponsor_vendor_manager
    transitionSponsorPublish({
      sponsorId: spRes.sponsor!.id,
      nextStatus: 'asset_approved',
      actorId: 'svm-1',
      actorRoles: ['sponsor_vendor_manager'],
    });
    transitionSponsorPublish({
      sponsorId: spRes.sponsor!.id,
      nextStatus: 'published',
      actorId: 'svm-1',
      actorRoles: ['sponsor_vendor_manager'],
    });

    const wall = getPublicPublishedSponsorWall();
    expect(wall).toHaveLength(1);
    expect(wall[0]).not.toHaveProperty('legalName');
    expect(wall[0]).not.toHaveProperty('contractAmountPaise');

    // Past expiry date auto-hides logo automatically
    expect(getPublicPublishedSponsorWall(Date.parse('2027-02-15T00:00:00.000Z'))).toHaveLength(0);

    // Post-event report excludes attendee PII
    const report = generatePostEventSponsorReport(spRes.sponsor!.id);
    expect(report?.attendeeDataShared).toBe(false);
  });
});
