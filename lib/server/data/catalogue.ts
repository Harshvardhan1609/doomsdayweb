import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { createSupabaseServerClient } from '@/lib/server/supabase/server';
import { DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '@/lib/config/flags';

export interface DevDataSummary {
  source: 'supabase' | 'unseeded_or_offline';
  errorMessage?: string;
  flags: FeatureFlags;
  counts: {
    editions: number;
    zones: number;
    events: number;
    sessions: number;
    passPriceVersions: number;
    capacityBuckets: number;
    rubrics: number;
    stalls: number;
    volunteerPosts: number;
    launchGates: number;
  };
  editionPreview?: {
    slug: string;
    lifecycle_status: string;
    venue_confirmed: boolean;
    starts_at: string;
    ends_at: string;
  };
}

export async function getPublicFeatureFlagsFromDb(): Promise<FeatureFlags> {
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('feature_flags').select('key, enabled');
    if (error || !data || data.length === 0) return DEFAULT_FEATURE_FLAGS;

    const merged: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS };
    for (const row of data) {
      if (row.key in merged) {
        merged[row.key as keyof FeatureFlags] = Boolean(row.enabled);
      }
    }
    return merged;
  } catch {
    return DEFAULT_FEATURE_FLAGS;
  }
}

/**
 * Dev-only server helper that inspects schema seed counts via the privileged server client.
 * Never exposed in production or imported into client components.
 */
export async function getDevDatabaseSummary(): Promise<DevDataSummary> {
  const emptyCounts = {
    editions: 0,
    zones: 0,
    events: 0,
    sessions: 0,
    passPriceVersions: 0,
    capacityBuckets: 0,
    rubrics: 0,
    stalls: 0,
    volunteerPosts: 0,
    launchGates: 0,
  };

  try {
    const admin = createSupabaseAdminClient();
    const [
      editionsRes,
      flagsRes,
      zonesRes,
      eventsRes,
      sessionsRes,
      pricesRes,
      bucketsRes,
      rubricsRes,
      stallsRes,
      postsRes,
      gatesRes,
    ] = await Promise.all([
      admin.from('festival_editions').select('slug, lifecycle_status, venue_confirmed, starts_at, ends_at'),
      admin.from('feature_flags').select('key, enabled'),
      admin.from('zones').select('id', { count: 'exact', head: true }),
      admin.from('events').select('id', { count: 'exact', head: true }),
      admin.from('event_sessions').select('id', { count: 'exact', head: true }),
      admin.from('pass_price_versions').select('id', { count: 'exact', head: true }),
      admin.from('capacity_buckets').select('id', { count: 'exact', head: true }),
      admin.from('rubric_versions').select('id', { count: 'exact', head: true }),
      admin.from('stalls').select('id', { count: 'exact', head: true }),
      admin.from('volunteer_posts').select('id', { count: 'exact', head: true }),
      admin.from('launch_gates').select('id', { count: 'exact', head: true }),
    ]);

    if (editionsRes.error) {
      return {
        source: 'unseeded_or_offline',
        errorMessage: editionsRes.error.message,
        flags: DEFAULT_FEATURE_FLAGS,
        counts: emptyCounts,
      };
    }

    const flags: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS };
    for (const row of flagsRes.data ?? []) {
      if (row.key in flags) {
        flags[row.key as keyof FeatureFlags] = Boolean(row.enabled);
      }
    }

    return {
      source: 'supabase',
      flags,
      counts: {
        editions: editionsRes.data?.length ?? 0,
        zones: zonesRes.count ?? 0,
        events: eventsRes.count ?? 0,
        sessions: sessionsRes.count ?? 0,
        passPriceVersions: pricesRes.count ?? 0,
        capacityBuckets: bucketsRes.count ?? 0,
        rubrics: rubricsRes.count ?? 0,
        stalls: stallsRes.count ?? 0,
        volunteerPosts: postsRes.count ?? 0,
        launchGates: gatesRes.count ?? 0,
      },
      editionPreview: editionsRes.data?.[0],
    };
  } catch (err) {
    return {
      source: 'unseeded_or_offline',
      errorMessage: err instanceof Error ? err.message : 'Unable to query Supabase',
      flags: DEFAULT_FEATURE_FLAGS,
      counts: emptyCounts,
    };
  }
}
