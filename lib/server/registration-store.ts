import crypto from 'node:crypto';
import type { PassId } from '@/lib/config/passes';
import { PASSES } from '@/lib/config/passes';
import { SEED_EVENTS } from '@/lib/domain/seed-catalogue';
import type {
  DelegationMemberDraft,
  RegistrationApplicationRecord,
} from '@/lib/domain/types';

export interface BucketCounter {
  bucketKey: string;
  totalCapacity: number;
  usedCount: number;
}

const regStore = {
  applications: [] as RegistrationApplicationRecord[],
  buckets: new Map<string, BucketCounter>([
    ['day-2026-12-24', { bucketKey: 'day-2026-12-24', totalCapacity: 800, usedCount: 0 }],
    ['day-2026-12-25', { bucketKey: 'day-2026-12-25', totalCapacity: 800, usedCount: 0 }],
    ...SEED_EVENTS.filter((e) => e.capTotal !== null).map(
      (e) =>
        [
          `event-${e.id}`,
          { bucketKey: `event-${e.id}`, totalCapacity: e.capTotal!, usedCount: 0 },
        ] as const,
    ),
  ]),
  waitlist: [] as Array<{
    id: string;
    applicationId: string;
    eventId: string | null;
    rank: number;
    status: 'waiting' | 'notified';
    createdAt: string;
  }>,
};

export function getRegistrationHarnessStore() {
  return regStore;
}

export function computeServerApplicationTotalPaise(params: {
  passTypeId: PassId;
  delegationMembers: DelegationMemberDraft[];
  flowType: 'visitor' | 'student' | 'delegation';
  priceLookup: Map<PassId, { publicPricePaise: number; institutionPricePaise: number }>;
}): number {
  if (params.flowType === 'delegation') {
    const activeMembers = params.delegationMembers.filter((m) => m.memberStatus !== 'removed');
    const verifiedOrAcceptedCount = activeMembers.filter(
      (m) => m.memberStatus === 'accepted' || m.memberStatus === 'verified',
    ).length;
    const eligibleForInstRate = verifiedOrAcceptedCount >= 5;

    return activeMembers.reduce((sum, member) => {
      const prices = params.priceLookup.get(member.passTypeId) ?? PASSES[member.passTypeId];
      return sum + (eligibleForInstRate ? prices.institutionPricePaise : prices.publicPricePaise);
    }, 0);
  }

  const prices = params.priceLookup.get(params.passTypeId) ?? PASSES[params.passTypeId];
  return prices.publicPricePaise;
}

export function runHarnessAtomicHold(applicationId: string): {
  ok: boolean;
  waitlisted?: boolean;
  waitlistRank?: number;
  errorCode?: string;
  errorMessage?: string;
  expiresAt?: string;
} {
  const app = regStore.applications.find((a) => a.id === applicationId);
  if (!app) {
    return { ok: false, errorCode: 'NOT_FOUND', errorMessage: 'Application not found.' };
  }
  if (app.status === 'held' && app.reservationExpiresAt) {
    return { ok: true, expiresAt: app.reservationExpiresAt };
  }

  if (app.flowType === 'delegation') {
    const acceptedCount = app.delegationMembers.filter(
      (m) => m.memberStatus === 'accepted' || m.memberStatus === 'verified',
    ).length;
    if (acceptedCount < 5) {
      return {
        ok: false,
        errorCode: 'DELEGATION_MIN_FIVE',
        errorMessage: 'Institutional rate requires at least 5 unique accepted/verified students.',
      };
    }

    const minorCount = app.delegationMembers.filter(
      (m) => m.memberStatus !== 'removed' && !m.is18Plus,
    ).length;
    const unconsentedMinors = app.delegationMembers.filter(
      (m) =>
        m.memberStatus !== 'removed' &&
        !m.is18Plus &&
        m.guardianConsentStatus !== 'verified' &&
        m.guardianConsentStatus !== 'submitted',
    ).length;

    if (unconsentedMinors > 0) {
      return {
        ok: false,
        errorCode: 'MISSING_CONSENT',
        errorMessage: 'Minor delegation members require guardian consent before reserving seats.',
      };
    }
    if (minorCount > 0 && !app.facultyEscortName) {
      return {
        ok: false,
        errorCode: 'ESCORT_REQUIRED',
        errorMessage: 'Adult faculty escort (1 per 15 minors) is required before seat hold.',
      };
    }
  } else if (!app.is18Plus && app.guardianConsentStatus === 'missing') {
    return {
      ok: false,
      errorCode: 'MISSING_CONSENT',
      errorMessage: 'Under-18 applicants require guardian consent details before a seat hold.',
    };
  }

  const headcount =
    app.flowType === 'delegation'
      ? Math.max(
          1,
          app.delegationMembers.filter((m) => m.memberStatus !== 'removed').length,
        )
      : 1;

  const targetKeys: Array<{ key: string; qty: number; eventId: string | null }> = [];
  for (const date of app.chosenDates) {
    targetKeys.push({ key: `day-${date}`, qty: headcount, eventId: null });
  }
  for (const evId of [...app.selectedEvents, ...app.reserveEvents, ...app.reservedCommonEvents]) {
    if (regStore.buckets.has(`event-${evId}`)) {
      targetKeys.push({ key: `event-${evId}`, qty: 1, eventId: evId });
    }
  }

  // All-or-nothing check across sorted bucket keys
  for (const target of targetKeys) {
    const b = regStore.buckets.get(target.key);
    if (b && b.usedCount + target.qty > b.totalCapacity) {
      app.status = 'waitlisted';
      const rank = regStore.waitlist.filter((w) => w.eventId === target.eventId).length + 1;
      regStore.waitlist.push({
        id: crypto.randomUUID(),
        applicationId: app.id,
        eventId: target.eventId,
        rank,
        status: 'waiting',
        createdAt: new Date().toISOString(),
      });
      app.waitlistRank = rank;
      app.updatedAt = new Date().toISOString();
      return {
        ok: false,
        waitlisted: true,
        waitlistRank: rank,
        errorCode: 'CAPACITY_FULL',
        errorMessage: `Capacity full for ${target.key}; waitlisted at #${rank}.`,
      };
    }
  }

  for (const target of targetKeys) {
    const b = regStore.buckets.get(target.key);
    if (b) b.usedCount += target.qty;
  }

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  app.status = 'held';
  app.reservationExpiresAt = expiresAt;
  app.updatedAt = new Date().toISOString();
  return { ok: true, expiresAt };
}
