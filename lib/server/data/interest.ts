import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import type {
  AuthenticatedActor,
  HarnessInterestRecord,
  InterestAdminSnapshot,
} from '@/lib/domain/types';
import { getPublicHarnessStore } from '@/lib/server/harness-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

export type { InterestAdminSnapshot };

function summarize(records: HarnessInterestRecord[]): InterestAdminSnapshot {
  const roleMap = new Map<string, number>();
  const catMap = new Map<string, number>();

  for (const r of records) {
    roleMap.set(r.applicantRole, (roleMap.get(r.applicantRole) ?? 0) + 1);
    for (const c of r.categoriesOfInterest) {
      catMap.set(c, (catMap.get(c) ?? 0) + 1);
    }
  }

  return {
    records,
    byRole: Array.from(roleMap.entries()).map(([role, count]) => ({ role, count })),
    byCategory: Array.from(catMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export async function getInterestAdminData(
  actor: AuthenticatedActor,
): Promise<InterestAdminSnapshot> {
  const harnessStore = getPublicHarnessStore();

  if (!(actor.isTestHarness && process.env.NODE_ENV !== 'production')) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin
        .from('interest_registrations')
        .select('*')
        .eq('edition_id', EDITION_ID)
        .order('updated_at', { ascending: false })
        .limit(500);

      if (!error && data) {
        const mapped: HarnessInterestRecord[] = data.map((row) => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          phone: row.phone,
          applicantRole: row.applicant_role,
          institutionName: row.institution_name,
          categoriesOfInterest: row.categories_of_interest ?? [],
          preferredDates: row.preferred_dates ?? [],
          marketingOptIn: row.marketing_opt_in,
          sourceLocale: row.source_locale,
          outboxStatus: 'queued',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }));
        return summarize(mapped);
      }
    } catch {
      // Fallback to harness store
    }
  }

  return summarize(harnessStore.interestRegistrations);
}
