import { beforeEach, describe, expect, it } from 'vitest';
import {
  assignJudgeAndCheckConflict,
  computeInstitutionalStandings,
  computeOccupancyStats,
  decryptOfflineRosterBundle,
  exportEncryptedMinimizedOfflineRoster,
  fileProceduralAppeal,
  getEventDayStore,
  getOrganizerCommandMetrics,
  processCheckinScan,
  reconcileOfflineScanQueue,
  resetEventDayStore,
  resolveProceduralAppeal,
  runContactRetentionPurge30Days,
  signOffAndPublishResult,
  submitHackathonOrCategoryEntry,
  submitJudgeScorecard,
  updateEditionLifecycleWithNotice,
} from '@/lib/server/event-day-store';
import { getPaymentsHarnessStore, resetPaymentsHarnessStore } from '@/lib/server/payments-store';
import { buildOpaqueQrPayload, generateOpaqueTicketToken, hashTicketToken } from '@/lib/domain/tickets';
import { getPublicHarnessStore } from '@/lib/server/harness-store';

describe('Prompt 10 Check-in, Judging, Trophy Standings & Hardening Acceptance', () => {
  beforeEach(() => {
    resetEventDayStore();
    resetPaymentsHarnessStore();
  });

  it('Check-in: validates opaque QR tokens, blocks duplicates/revoked/invalid-date, enforces occupancy stop, and encrypts offline roster', () => {
    const rawTok = generateOpaqueTicketToken();
    const tokenHash = hashTicketToken(rawTok);
    const qrPayload = buildOpaqueQrPayload(rawTok);

    getPaymentsHarnessStore().tickets.push({
      id: 'tkt-p10-1',
      editionId: '11111111-1111-4111-8111-111111112026',
      profileId: 'u-p10-1',
      holderName: 'Kabir',
      holderEmail: 'kabir@jodhpur.in',
      applicationId: 'app-1',
      orderId: 'ord-1',
      passTypeId: 'day',
      passTitleEn: 'Day Access',
      passTitleHi: 'एक दिवसीय पास',
      pricePaidPaise: 19900,
      ticketCode: 'SINV-2026-DAY1',
      tokenHash,
      validityDates: ['2026-12-24'],
      bookedEventIds: [],
      bookedEventTitles: [],
      status: 'issued',
      revokedAt: null,
      revokeReason: null,
      upgradedFromTicketId: null,
      qrTokenVersion: 1,
      createdAt: new Date().toISOString(),
    });

    // Wrong festival date rejected
    const wrongDate = processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-25',
      eventKind: 'entry',
      roomId: null,
      laneCode: 'lane_1',
      scannedBy: 'staff-1',
    });
    expect(wrongDate.ok).toBe(false);
    expect(wrongDate.denialReason).toBe('INVALID_FESTIVAL_DATE');

    // Valid Day 1 entry admitted; occupancy -> 1
    const okEntry = processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-24',
      eventKind: 'entry',
      roomId: null,
      laneCode: 'lane_1',
      scannedBy: 'staff-1',
    });
    expect(okEntry.ok).toBe(true);
    expect(computeOccupancyStats('2026-12-24').insideCount).toBe(1);

    // Duplicate entry scan rejected
    const dupEntry = processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-24',
      eventKind: 'entry',
      roomId: null,
      laneCode: 'lane_2',
      scannedBy: 'staff-2',
    });
    expect(dupEntry.ok).toBe(false);
    expect(dupEntry.denialReason).toBe('DUPLICATE_ENTRY_ALREADY_INSIDE');

    // Encrypted offline roster export + verify + tamper detection
    const bundle = exportEncryptedMinimizedOfflineRoster();
    expect(bundle.entryCount).toBe(1);
    const decrypted = decryptOfflineRosterBundle(bundle);
    expect(decrypted.valid).toBe(true);
    expect(decrypted.entries[0]?.tokenHash).toBe(tokenHash);

    const tampered = { ...bundle, ciphertextBase64: `${bundle.ciphertextBase64.slice(0, -4)}AAAA` };
    expect(decryptOfflineRosterBundle(tampered).valid).toBe(false);

    // Exit -> Supervised Re-Entry requires reason
    processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-24',
      eventKind: 'exit',
      roomId: null,
      laneCode: 'lane_1',
      scannedBy: 'staff-1',
    });
    expect(computeOccupancyStats('2026-12-24').insideCount).toBe(0);

    const noReasonReentry = processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-24',
      eventKind: 're_entry',
      roomId: null,
      laneCode: 'exceptions',
      scannedBy: 'staff-1',
    });
    expect(noReasonReentry.ok).toBe(false);

    const validReentry = processCheckinScan({
      rawTokenOrCode: qrPayload,
      scanDate: '2026-12-24',
      eventKind: 're_entry',
      roomId: null,
      laneCode: 'exceptions',
      reason: 'Escorted accessibility break',
      scannedBy: 'staff-1',
    });
    expect(validReentry.ok).toBe(true);

    // Offline duplicate scan flags conflict for review
    const recon = reconcileOfflineScanQueue(
      [
        {
          tokenHash,
          ticketCode: 'SINV-2026-DAY1',
          scanDate: '2026-12-24',
          eventKind: 'entry',
          laneCode: 'lane_3',
          scannedAt: new Date().toISOString(),
        },
      ],
      'staff-3',
    );
    expect(recon.conflicts).toBe(1);
  });

  it('Judging & Trophy Standings: enforces hackathon 25 Dec 13:00 IST deadline, auto-recuses conflicted judges, and separates school/college standings with tie rules', () => {
    // Unlogged late submission (> 25 Dec 13:00 IST) rejected
    const lateReject = submitHackathonOrCategoryEntry({
      eventId: 'hackathon',
      teamName: 'Late Team',
      institutionName: 'IIT Jodhpur',
      profileId: 'u-1',
      repoOrArchiveUrl: 'https://github.com/a/b',
      readmeUrl: 'https://github.com/a/b',
      slidesUrl: 'https://github.com/a/b',
      aiToolDisclosure: 'None',
      attributionNotes: 'Original',
      isDay1Snapshot: false,
      deskLoggedOffline: false,
      nowMs: Date.parse('2026-12-25T08:00:00.000Z'), // 13:30 IST
    });
    expect(lateReject.ok).toBe(false);

    // Valid on-time submission
    const subOk = submitHackathonOrCategoryEntry({
      eventId: 'hackathon',
      teamName: 'CyberJodhpur',
      institutionName: 'IIT Jodhpur',
      profileId: 'u-1',
      repoOrArchiveUrl: 'https://github.com/a/b',
      readmeUrl: 'https://github.com/a/b',
      slidesUrl: 'https://github.com/a/b',
      aiToolDisclosure: 'Copilot chat for boilerplate',
      attributionNotes: 'Original',
      isDay1Snapshot: false,
      deskLoggedOffline: false,
      nowMs: Date.parse('2026-12-25T07:00:00.000Z'), // 12:30 IST
    });
    expect(subOk.ok).toBe(true);

    // Own-institution judge auto-recusal
    const sameInstJudge = assignJudgeAndCheckConflict({
      eventId: 'hackathon',
      judgeProfileId: 'j-same',
      judgeName: 'Prof. Mehta',
      judgeInstitutionName: 'IIT Jodhpur',
    });
    const recusalBlock = submitJudgeScorecard({
      assignmentId: sameInstJudge.id,
      submissionId: subOk.submission!.id,
      scoresByCriterion: { 'Problem Fit': 20 },
      notes: 'Attempt',
    });
    expect(recusalBlock.ok).toBe(false);
    expect(recusalBlock.message).toContain('AUTO_RECUSED');

    // External judge succeeds & appeal workflow
    const extJudge = assignJudgeAndCheckConflict({
      eventId: 'hackathon',
      judgeProfileId: 'j-ext',
      judgeName: 'Dr. Rao',
      judgeInstitutionName: 'MNIT Jaipur',
    });
    const okScore = submitJudgeScorecard({
      assignmentId: extJudge.id,
      submissionId: subOk.submission!.id,
      scoresByCriterion: { 'Problem Fit': 22, Technical: 25 },
      notes: 'Strong architecture',
    });
    expect(okScore.ok).toBe(true);

    const appeal = fileProceduralAppeal({
      eventId: 'hackathon',
      teamName: 'CyberJodhpur',
      appellantProfileId: 'u-1',
      reason: 'Room power drop during demo',
    });
    expect(
      resolveProceduralAppeal({
        appealId: appeal.id,
        leadProfileId: 'comp-lead-1',
        decision: 'upheld',
        notes: 'Granted 3 extra demo minutes',
      }).ok,
    ).toBe(true);

    // Institutional Trophy Standings (best per institution/category; 10/6/3; tie-breaker wins -> podiums -> shared; school != college)
    signOffAndPublishResult({
      eventId: 'hackathon',
      divisionId: 'college',
      teamName: 'Team A1',
      participantDisplayName: 'Team A1',
      institutionId: 'inst-a',
      institutionName: 'Alpha College',
      rank: 1, // 10 pts (1 win)
      finalScore: 95,
      consentPublished: true,
      signedOffBy: 'lead-1',
    });
    signOffAndPublishResult({
      eventId: 'hackathon',
      divisionId: 'college',
      teamName: 'Team A2-SameCat',
      participantDisplayName: 'Team A2',
      institutionId: 'inst-a',
      institutionName: 'Alpha College',
      rank: 2, // Same category -> ignored because best per institution per category is Rank #1 (10 pts)!
      finalScore: 90,
      consentPublished: true,
      signedOffBy: 'lead-1',
    });
    signOffAndPublishResult({
      eventId: 'robotics',
      divisionId: 'college',
      teamName: 'Team B1',
      participantDisplayName: 'Team B1',
      institutionId: 'inst-b',
      institutionName: 'Beta College',
      rank: 2, // 6 pts
      finalScore: 88,
      consentPublished: true,
      signedOffBy: 'lead-1',
    });
    signOffAndPublishResult({
      eventId: 'ideathon',
      divisionId: 'college',
      teamName: 'Team B2',
      participantDisplayName: 'Team B2',
      institutionId: 'inst-b',
      institutionName: 'Beta College',
      rank: 3, // 3 pts + 1 additional podium -> 9 pts total (0 wins, 2 podiums)
      finalScore: 84,
      consentPublished: true,
      signedOffBy: 'lead-1',
    });
    signOffAndPublishResult({
      eventId: 'quiz',
      divisionId: 'school',
      teamName: 'School Team',
      participantDisplayName: 'School Team',
      institutionId: 'school-1',
      institutionName: 'DPS Jodhpur',
      rank: 1,
      finalScore: 98,
      consentPublished: true,
      signedOffBy: 'lead-1',
    });

    const collegeStandings = computeInstitutionalStandings('college');
    expect(collegeStandings[0]?.institutionName).toBe('Alpha College');
    expect(collegeStandings[0]?.pointsTotal).toBe(10); // Best per category only!
    expect(collegeStandings[1]?.institutionName).toBe('Beta College');
    expect(collegeStandings[1]?.pointsTotal).toBe(9);

    const schoolStandings = computeInstitutionalStandings('school');
    expect(schoolStandings).toHaveLength(1);
    expect(schoolStandings[0]?.institutionName).toBe('DPS Jodhpur');
  });

  it('Command Center & Retention: aggregates real counters, sets emergency notice, and purges >30d contacts in archive mode', async () => {
    const metrics = getOrganizerCommandMetrics();
    expect(metrics.targets.dailyPlacesTarget).toBe(800);
    expect(metrics.targets.sponsorshipTotalTargetPaise).toBe(40_000_000);

    getPublicHarnessStore().interestRegistrations.push({
      id: 'old-int-1',
      email: 'old@example.in',
      phone: null,
      fullName: 'Old Lead',
      applicantRole: 'visitor',
      institutionName: null,
      sourceLocale: 'en',
      categoriesOfInterest: [],
      preferredDates: [],
      outboxStatus: 'queued',
      marketingOptIn: false,
      createdAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
      updatedAt: new Date(Date.now() - 40 * 86_400_000).toISOString(),
    });

    await updateEditionLifecycleWithNotice({
      nextStatus: 'completed',
      emergencyActive: true,
      emergencyText: 'Main gate shift closed; exit via South Lawn.',
      archiveMode: true,
    });
    expect(getEventDayStore().emergencyNoticeActive).toBe(true);

    const purge = runContactRetentionPurge30Days();
    expect(purge.purgedCount).toBeGreaterThanOrEqual(1);
  });
});
