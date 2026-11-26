import type {
  AdminRegistrationsSnapshot,
  AuthenticatedActor,
  RegistrationApplicationRecord,
} from '@/lib/domain/types';
import { getActiveFeatureFlags } from '@/lib/server/data/public';
import { getRegistrationHarnessStore } from '@/lib/server/registration-store';

export async function getParticipantRegistrationContext(
  actor: AuthenticatedActor,
): Promise<{
  ownApplications: RegistrationApplicationRecord[];
  captainDelegations: RegistrationApplicationRecord[];
  facultyScoped: RegistrationApplicationRecord[];
  paidSalesEnabled: boolean;
  esportsSalesEnabled: boolean;
}> {
  const [flags, store] = await Promise.all([
    getActiveFeatureFlags(),
    Promise.resolve(getRegistrationHarnessStore()),
  ]);

  // Strict per-owner & per-institution scoping: never expose unrelated students or other schools
  const ownApplications = store.applications.filter(
    (a) => a.applicantProfileId === actor.id,
  );
  const captainDelegations = store.applications.filter(
    (a) =>
      a.flowType === 'delegation' &&
      (a.applicantProfileId === actor.id ||
        a.delegationMembers.some((m) => m.email.toLowerCase() === actor.email.toLowerCase())),
  );
  const facultyScoped = actor.accountTypes.includes('faculty')
    ? store.applications.filter(
        (a) =>
          a.flowType === 'delegation' &&
          a.facultyEscortContact?.toLowerCase().includes(actor.email.toLowerCase()),
      )
    : [];

  return {
    ownApplications,
    captainDelegations,
    facultyScoped,
    paidSalesEnabled: flags.paid_sales_enabled,
    esportsSalesEnabled: flags.esports_sales_enabled,
  };
}

export async function getAdminRegistrationsSnapshot(): Promise<AdminRegistrationsSnapshot> {
  const [flags, store] = await Promise.all([
    getActiveFeatureFlags(),
    Promise.resolve(getRegistrationHarnessStore()),
  ]);

  const bucketRemaining: Record<string, number> = {};
  for (const [key, b] of store.buckets.entries()) {
    bucketRemaining[key] = Math.max(0, b.totalCapacity - b.usedCount);
  }

  const byEmail = new Map<string, string[]>();
  for (const app of store.applications) {
    const email = app.applicantEmail.toLowerCase();
    const list = byEmail.get(email) ?? [];
    list.push(app.id);
    byEmail.set(email, list);
  }

  const duplicateGroups = Array.from(byEmail.entries())
    .filter(([, ids]) => ids.length > 1)
    .map(([email, applicationIds]) => ({ email, applicationIds }));

  return {
    applications: store.applications,
    paidSalesEnabled: flags.paid_sales_enabled,
    esportsSalesEnabled: flags.esports_sales_enabled,
    bucketRemaining,
    duplicateGroups,
  };
}
