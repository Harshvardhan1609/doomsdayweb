import { describe, expect, it } from 'vitest';
import { evaluateRegistrationSchedule } from '@/lib/domain/clash';

describe('Clash Engine (Buffers, Potential Finals, Pass Allowances & Fixtures)', () => {
  it('denies BGMI + VALORANT and denies VALORANT + Robotics / Group Dance / Cosplay', () => {
    const bgmiVal = evaluateRegistrationSchedule({
      passTypeId: 'multi',
      chosenDates: ['2026-12-24', '2026-12-25'],
      competitiveEventIds: ['bgmi', 'valorant'],
      is18Plus: true,
      esportsSalesEnabled: true,
    });
    expect(bgmiVal.allowed).toBe(false);
    expect(bgmiVal.reasons.some((r) => r.code === 'SESSION_OVERLAP')).toBe(true);

    for (const incompatible of ['robotics', 'group-dance', 'judged-cosplay']) {
      const res = evaluateRegistrationSchedule({
        passTypeId: 'multi',
        chosenDates: ['2026-12-24', '2026-12-25'],
        competitiveEventIds: ['valorant', incompatible],
        is18Plus: true,
        esportsSalesEnabled: true,
      });
      expect(res.allowed, `VALORANT + ${incompatible} must clash`).toBe(false);
      expect(res.reasons.some((r) => r.code === 'SESSION_OVERLAP')).toBe(true);
    }
  });

  it('denies Hackathon paired with competing daytime categories and recommends Competitor tier', () => {
    const res = evaluateRegistrationSchedule({
      passTypeId: 'multi',
      chosenDates: ['2026-12-24', '2026-12-25'],
      competitiveEventIds: ['hackathon', 'robotics'],
      is18Plus: true,
    });
    expect(res.allowed).toBe(false);
    expect(res.recommendedPassId).toBe('competitor');
    expect(res.reasons.some((r) => r.code === 'HACKATHON_RECOMMENDATION')).toBe(true);
    expect(res.reasons.some((r) => r.code === 'SESSION_OVERLAP')).toBe(true);
  });

  it('allows Solo Singing + Group Dance, BGMI + Group Dance, and Solo Singing + Judged Cosplay', () => {
    const allowedPairs: Array<[string, string]> = [
      ['solo-singing', 'group-dance'],
      ['bgmi', 'group-dance'],
      ['solo-singing', 'judged-cosplay'],
    ];

    for (const pair of allowedPairs) {
      const res = evaluateRegistrationSchedule({
        passTypeId: 'multi',
        chosenDates: ['2026-12-24', '2026-12-25'],
        competitiveEventIds: pair,
        is18Plus: true,
        esportsSalesEnabled: true,
      });
      expect(res.allowed, `Pair ${pair.join(' + ')} should be allowed cleanly`).toBe(true);
    }
  });

  it('enforces Day Access + Ideathon denial, common activity non-counting, 18+ esports, and reserve choice limits', () => {
    // Day Access + Ideathon denied (requires both days)
    const dayIdeathon = evaluateRegistrationSchedule({
      passTypeId: 'day',
      chosenDates: ['2026-12-24'],
      competitiveEventIds: [],
      commonEventIds: ['ideathon'],
      is18Plus: true,
    });
    expect(dayIdeathon.allowed).toBe(false);
    expect(dayIdeathon.reasons.some((r) => r.code === 'BOTH_DAYS_REQUIRED')).toBe(true);

    // Two-Day + common Painting (Day 1) allowed without consuming competitive choices
    const twoDayPainting = evaluateRegistrationSchedule({
      passTypeId: 'two_day',
      chosenDates: ['2026-12-24', '2026-12-25'],
      competitiveEventIds: [],
      commonEventIds: ['painting'],
      is18Plus: false,
    });
    expect(twoDayPainting.allowed).toBe(true);
    expect(twoDayPainting.competitiveUnitsUsed).toBe(0);
    expect(twoDayPainting.commonReservedCount).toBe(1);

    // Playing reserve counts toward competitive choices (1 slot on Competitor + 1 reserve = 2 -> denied!)
    const reserveLimit = evaluateRegistrationSchedule({
      passTypeId: 'competitor',
      chosenDates: ['2026-12-24', '2026-12-25'],
      competitiveEventIds: ['solo-singing'],
      reserveEventIds: ['group-dance'],
      is18Plus: true,
    });
    expect(reserveLimit.allowed).toBe(false);
    expect(reserveLimit.reasons.some((r) => r.code === 'CHOICE_LIMIT_EXCEEDED')).toBe(true);

    // Under-18 esports blocked even if sales flag enabled
    const underage = evaluateRegistrationSchedule({
      passTypeId: 'competitor',
      chosenDates: ['2026-12-24', '2026-12-25'],
      competitiveEventIds: ['bgmi'],
      is18Plus: false,
      esportsSalesEnabled: true,
    });
    expect(underage.allowed).toBe(false);
    expect(underage.reasons.some((r) => r.code === 'UNDERAGE_ESPORTS')).toBe(true);
  });
});
