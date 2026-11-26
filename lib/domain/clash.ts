import { PASSES, type PassId } from '@/lib/config/passes';
import {
  SEED_EVENTS,
  SEED_SESSIONS,
  type SeedEventRecord,
  type SeedSessionRecord,
} from '@/lib/domain/seed-catalogue';

export interface ClashCheckInput {
  passTypeId: PassId;
  chosenDates: Array<'2026-12-24' | '2026-12-25'>;
  competitiveEventIds: string[];
  reserveEventIds?: string[];
  commonEventIds?: string[];
  is18Plus: boolean;
  division?: 'school' | 'college' | 'open';
  esportsSalesEnabled?: boolean;
  eventsCatalogue?: SeedEventRecord[];
  sessionsCatalogue?: SeedSessionRecord[];
}

export interface ClashReason {
  code:
    | 'DAY_MISMATCH'
    | 'BOTH_DAYS_REQUIRED'
    | 'CHOICE_LIMIT_EXCEEDED'
    | 'COMMON_NOT_COUNTED_INFO'
    | 'UNDERAGE_ESPORTS'
    | 'ESPORTS_PERMISSION_HOLD'
    | 'SESSION_OVERLAP'
    | 'HACKATHON_RECOMMENDATION';
  severity: 'error' | 'info';
  messageEn: string;
  messageHi: string;
  events?: string[];
}

export interface ClashCheckResult {
  allowed: boolean;
  reasons: ClashReason[];
  competitiveUnitsUsed: number;
  competitiveAllowance: number;
  commonReservedCount: number;
  recommendedPassId?: PassId;
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function istDateOf(iso: string): '2026-12-19' | '2026-12-20' | '2026-12-24' | '2026-12-25' | string {
  const istMs = new Date(iso).getTime() + IST_OFFSET_MS;
  return new Date(istMs).toISOString().slice(0, 10);
}

/**
 * Pure bilingual Clash & Eligibility Engine (§3).
 * Evaluates pass days, 18+ esports gates, competitive vs reserve allowance,
 * common activities exclusion, reporting buffers (20m), movement buffers (10m),
 * potential final windows, and rehearsal windows.
 */
export function evaluateRegistrationSchedule(input: ClashCheckInput): ClashCheckResult {
  const events = input.eventsCatalogue ?? SEED_EVENTS;
  const sessions = input.sessionsCatalogue ?? SEED_SESSIONS;
  const eventMap = new Map(events.map((e) => [e.id, e]));
  const pass = PASSES[input.passTypeId];
  const reasons: ClashReason[] = [];

  const uniqueComp = Array.from(new Set(input.competitiveEventIds));
  const uniqueReserves = Array.from(new Set(input.reserveEventIds ?? []));
  const uniqueCommon = Array.from(new Set(input.commonEventIds ?? []));

  // 1. Validate pass dates count
  if (pass.validityDays === 1 && input.chosenDates.length !== 1) {
    reasons.push({
      code: 'DAY_MISMATCH',
      severity: 'error',
      messageEn: 'Day Access requires choosing exactly one date (24 Dec or 25 Dec 2026).',
      messageHi: 'एक दिवसीय पास के लिए ठीक एक तिथि (24 या 25 दिसंबर 2026) चुनना आवश्यक है।',
    });
  } else if (pass.validityDays === 2 && input.chosenDates.length < 2) {
    reasons.push({
      code: 'DAY_MISMATCH',
      severity: 'error',
      messageEn: `${pass.publicName} applies to both 24 & 25 December 2026.`,
      messageHi: `${pass.publicNameHi} 24 और 25 दिसंबर 2026 दोनों तिथियों के लिए मान्य है।`,
    });
  }

  // 2. Check competitive + reserve choices (common activities do NOT consume competitive allowance)
  const competitiveUnitsUsed = uniqueComp.length + uniqueReserves.length;
  if (competitiveUnitsUsed > pass.competitiveChoices) {
    reasons.push({
      code: 'CHOICE_LIMIT_EXCEEDED',
      severity: 'error',
      messageEn: `${pass.publicName} permits at most ${pass.competitiveChoices} competitive slot(s) (including reserves); ${competitiveUnitsUsed} selected.`,
      messageHi: `${pass.publicNameHi} अधिकतम ${pass.competitiveChoices} प्रतिस्पर्धी विकल्प (रिज़र्व सहित) की अनुमति देता है; ${competitiveUnitsUsed} चुने गए हैं।`,
    });
  }

  const allSelectedIds = Array.from(new Set([...uniqueComp, ...uniqueReserves, ...uniqueCommon]));

  // 3. Per-event eligibility, date validity & esports gates
  for (const evId of allSelectedIds) {
    const ev = eventMap.get(evId);
    if (!ev) continue;

    if (ev.requiresBothDays && pass.validityDays < 2) {
      reasons.push({
        code: 'BOTH_DAYS_REQUIRED',
        severity: 'error',
        messageEn: `${ev.title} requires attendance on both days; Day Access is not valid.`,
        messageHi: `${ev.titleHi} के लिए दोनों दिन उपस्थिति आवश्यक है; एक दिवसीय पास मान्य नहीं है।`,
        events: [ev.id],
      });
    }

    if (ev.requires18Plus && !input.is18Plus) {
      reasons.push({
        code: 'UNDERAGE_ESPORTS',
        severity: 'error',
        messageEn: `${ev.title} is restricted to verified 18+ participants.`,
        messageHi: `${ev.titleHi} केवल सत्यापित 18+ प्रतिभागियों के लिए है।`,
        events: [ev.id],
      });
    }

    if (ev.permissionStatus === 'hold' && !input.esportsSalesEnabled) {
      reasons.push({
        code: 'ESPORTS_PERMISSION_HOLD',
        severity: 'error',
        messageEn: `${ev.title} is currently on publisher permission hold (interest registration only).`,
        messageHi: `${ev.titleHi} वर्तमान में प्रकाशक अनुमति प्रतीक्षा में है (केवल रुचि पंजीकरण)।`,
        events: [ev.id],
      });
    }

    // Ensure Day Access date covers the event's campus sessions
    if (pass.validityDays === 1 && input.chosenDates.length === 1) {
      const chosen = input.chosenDates[0];
      const evCampusDays = sessions
        .filter((s) => s.eventId === ev.id && !s.isOnline)
        .map((s) => istDateOf(s.startsAtIso));
      if (evCampusDays.length > 0 && !evCampusDays.includes(chosen!)) {
        reasons.push({
          code: 'DAY_MISMATCH',
          severity: 'error',
          messageEn: `${ev.title} takes place on ${evCampusDays.join(' / ')}, which does not match your chosen date ${chosen}.`,
          messageHi: `${ev.titleHi} ${evCampusDays.join(' / ')} को निर्धारित है, जो आपकी चुनी तिथि ${chosen} से मेल नहीं खाता।`,
          events: [ev.id],
        });
      }
    }
  }

  // Recommend Competitor tier for Hackathon entrants
  if (uniqueComp.includes('hackathon') && pass.id === 'multi') {
    reasons.push({
      code: 'HACKATHON_RECOMMENDATION',
      severity: 'info',
      messageEn:
        'Hackathon occupies nearly all daytime slots on both days. We recommend the Competitor pass instead of Multi-Event.',
      messageHi:
        'हैकाथॉन दोनों दिनों के अधिकांश सत्रों में चलता है; मल्टी-इवेंट के स्थान पर प्रतियोगी पास चुनने की सलाह दी जाती है।',
      events: ['hackathon'],
    });
  }

  // 4. Expanded Session Interval Overlap Engine (including 20m reporting buffer, 10m movement buffer, finals & contingency buffers)
  type ExpandedWindow = {
    eventId: string;
    eventTitle: string;
    eventTitleHi: string;
    sessionTitle: string;
    startMs: number;
    endMs: number;
  };

  const expanded: ExpandedWindow[] = [];
  for (const evId of allSelectedIds) {
    const ev = eventMap.get(evId);
    if (!ev) continue;
    const evSessions = sessions.filter((s) => s.eventId === evId && !s.isOnline);
    for (const s of evSessions) {
      const startMs =
        new Date(s.startsAtIso).getTime() -
        (s.reportingBufferMinutes + s.movementBufferMinutes) * 60_000;
      const endMs = new Date(s.endsAtIso).getTime() + s.movementBufferMinutes * 60_000;
      expanded.push({
        eventId: ev.id,
        eventTitle: ev.title,
        eventTitleHi: ev.titleHi,
        sessionTitle: s.title,
        startMs,
        endMs,
      });
    }
  }

  const seenPairs = new Set<string>();
  for (let i = 0; i < expanded.length; i++) {
    for (let j = i + 1; j < expanded.length; j++) {
      const a = expanded[i]!;
      const b = expanded[j]!;
      if (a.eventId === b.eventId) continue;
      const pairKey = a.eventId < b.eventId ? `${a.eventId}:${b.eventId}` : `${b.eventId}:${a.eventId}`;
      if (seenPairs.has(pairKey)) continue;

      if (a.startMs < b.endMs && b.startMs < a.endMs) {
        seenPairs.add(pairKey);
        reasons.push({
          code: 'SESSION_OVERLAP',
          severity: 'error',
          messageEn: `Schedule clash: "${a.eventTitle}" (${a.sessionTitle}) overlaps "${b.eventTitle}" (${b.sessionTitle}) when including reporting, rehearsal, potential final, and 10m movement buffers.`,
          messageHi: `समय टकराव: "${a.eventTitleHi}" और "${b.eventTitleHi}" (रिपोर्टिंग, फाइनल और 10 मिनट आवागमन बफ़र सहित) एक ही समय में पड़ते हैं।`,
          events: [a.eventId, b.eventId],
        });
      }
    }
  }

  const hasError = reasons.some((r) => r.severity === 'error');
  return {
    allowed: !hasError,
    reasons,
    competitiveUnitsUsed,
    competitiveAllowance: pass.competitiveChoices,
    commonReservedCount: uniqueCommon.length,
    recommendedPassId: uniqueComp.includes('hackathon') ? 'competitor' : undefined,
  };
}
