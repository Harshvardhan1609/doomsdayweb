import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { DEFAULT_FEATURE_FLAGS, getFeatureFlags, type FeatureFlags } from '@/lib/config/flags';
import { PASS_LIST } from '@/lib/config/passes';
import { ZONE_LIST, type ZoneConfig, type ZoneId } from '@/lib/config/zones';
import {
  EDITION_ID,
  SEED_SESSIONS,
  type SeedEventRecord,
  type SeedSessionRecord,
} from '@/lib/domain/seed-catalogue';
import { getPublicHarnessStore } from '@/lib/server/harness-store';
import { getPublicPublishedSponsorWall } from '@/lib/server/ops-store';

import type { PublicPassOffer } from '@/lib/domain/types';

export type { PublicPassOffer };

export interface PublishedSponsorItem {
  id: string;
  displayName: string;
  tier: 'presenting' | 'zone' | 'community' | 'in_kind' | 'host';
  approvedZoneId: string | null;
  websiteUrl: string | null;
  altText: string;
  heroPlacementAgreed?: boolean;
  lightLogoSrc?: string | null;
  darkLogoSrc?: string | null;
}

const globalWithFlagOverride = globalThis as typeof globalThis & {
  __sinverseFlagOverrides?: Partial<FeatureFlags>;
  __sinverseFlagsCache?: { flags: FeatureFlags; expiresAt: number };
};

async function withFastTimeout<T>(promise: PromiseLike<T>, timeoutMs = 1500): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('supabase_ssr_timeout')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export function setHarnessFeatureFlagOverrides(overrides: Partial<FeatureFlags> | null): void {
  globalWithFlagOverride.__sinverseFlagOverrides = overrides ?? undefined;
}

export async function getActiveFeatureFlags(): Promise<FeatureFlags> {
  const envFlags = getFeatureFlags();
  const applyOverrides = (base: FeatureFlags): FeatureFlags =>
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production' && globalWithFlagOverride.__sinverseFlagOverrides
      ? { ...base, ...globalWithFlagOverride.__sinverseFlagOverrides }
      : base;

  if (process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production') {
    return applyOverrides(envFlags);
  }

  const cached = globalWithFlagOverride.__sinverseFlagsCache;
  if (cached && cached.expiresAt > Date.now()) {
    return applyOverrides(cached.flags);
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await withFastTimeout(
      admin.from('feature_flags').select('key, enabled'),
    );
    if (error || !data || data.length === 0) {
      globalWithFlagOverride.__sinverseFlagsCache = { flags: envFlags, expiresAt: Date.now() + 10_000 };
      return applyOverrides(envFlags);
    }
    const merged: FeatureFlags = { ...DEFAULT_FEATURE_FLAGS };
    for (const row of data) {
      if (row.key in merged) {
        merged[row.key as keyof FeatureFlags] = Boolean(row.enabled);
      }
    }
    globalWithFlagOverride.__sinverseFlagsCache = { flags: merged, expiresAt: Date.now() + 15_000 };
    return applyOverrides(merged);
  } catch {
    globalWithFlagOverride.__sinverseFlagsCache = { flags: envFlags, expiresAt: Date.now() + 10_000 };
    return applyOverrides(envFlags);
  }
}

export async function getAllEventsData(): Promise<SeedEventRecord[]> {
  const harnessEvents = getPublicHarnessStore().events;
  if (process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production') {
    return harnessEvents;
  }
  try {
    const admin = createSupabaseAdminClient();
    const [{ data: dbEvents, error }, { data: buckets }] = await withFastTimeout(
      Promise.all([
        admin.from('events').select('*').order('id', { ascending: true }),
        admin
          .from('capacity_buckets')
          .select('event_id, committed_count, total_capacity')
          .eq('bucket_type', 'competition'),
      ]),
    );

    if (error || !dbEvents || dbEvents.length === 0) {
      return harnessEvents;
    }

    const committedMap = new Map<string, number>();
    for (const b of buckets ?? []) {
      if (b.event_id) committedMap.set(b.event_id, b.committed_count);
    }

    const seedById = new Map(harnessEvents.map((e) => [e.id, e]));
    return dbEvents.map((row) => {
      const base = seedById.get(row.id);
      return {
        id: row.id,
        zoneId: row.zone_id as ZoneId,
        title: row.title,
        titleHi: row.title_hi,
        summary: row.summary,
        summaryHi: row.summary_hi,
        bookingUnit: row.booking_unit,
        teamMinSize: row.team_min_size,
        teamMaxSize: row.team_max_size,
        reserveAllowed: row.reserve_allowed,
        capTotal: row.cap_total,
        committedCount: committedMap.get(row.id) ?? 0,
        isCompetitive: row.is_competitive,
        isCommonActivity: row.is_common_activity,
        requiresBothDays: row.requires_both_days,
        requiresAudition: row.requires_audition,
        requires18Plus: row.requires_18_plus,
        permissionStatus: row.permission_status,
        status: row.status,
        prizePoolPaise: row.prize_pool_paise,
        prizeConfirmed: row.prize_confirmed,
        passNeeded: base?.passNeeded ?? (row.is_competitive ? 'competitor' : 'day'),
        allowedTools: base?.allowedTools ?? '',
        equipmentNotes: base?.equipmentNotes ?? '',
        rulesEn: base?.rulesEn ?? row.summary,
        rulesHi: base?.rulesHi ?? row.summary_hi,
        rubric: base?.rubric ?? [],
      };
    });
  } catch {
    return harnessEvents;
  }
}

export async function getEventBySlug(slug: string): Promise<SeedEventRecord | null> {
  const all = await getAllEventsData();
  return all.find((e) => e.id === slug) ?? null;
}

export async function getAllSessionsData(): Promise<SeedSessionRecord[]> {
  return SEED_SESSIONS;
}

export async function getPassOffersData(): Promise<PublicPassOffer[]> {
  const harnessStore = getPublicHarnessStore();

  if (!(process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production')) {
    try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await withFastTimeout(
      admin
        .from('pass_price_versions')
        .select('pass_type_id, version, public_price_paise, institution_price_paise, institution_min_members, status')
        .eq('edition_id', EDITION_ID)
        .order('version', { ascending: false }),
    );

    if (!error && data && data.length > 0) {
      return PASS_LIST.map((pass) => {
        const published = data.find((r) => r.pass_type_id === pass.id && r.status === 'published');
        const latest = published ?? data.find((r) => r.pass_type_id === pass.id);
        return {
          ...pass,
          publicPricePaise: latest?.public_price_paise ?? pass.publicPricePaise,
          institutionPricePaise: latest?.institution_price_paise ?? pass.institutionPricePaise,
          institutionMinMembers: latest?.institution_min_members ?? 5,
          priceVersion: latest?.version ?? 1,
          priceStatus: latest?.status ?? 'draft',
        };
      });
    }
    } catch {
      // Fallback to harness/draft seed store when DB isn't pushed
    }
  }

  return PASS_LIST.map((pass) => {
    const versions = harnessStore.passPriceVersions
      .filter((v) => v.passTypeId === pass.id)
      .sort((a, b) => b.version - a.version);
    const published = versions.find((v) => v.status === 'published');
    const latest = published ?? versions[0];
    return {
      ...pass,
      publicPricePaise: latest?.publicPricePaise ?? pass.publicPricePaise,
      institutionPricePaise: latest?.institutionPricePaise ?? pass.institutionPricePaise,
      institutionMinMembers: latest?.institutionMinMembers ?? 5,
      priceVersion: latest?.version ?? 1,
      priceStatus: latest?.status ?? 'draft',
    };
  });
}

export async function getPublishedSponsorsData(): Promise<PublishedSponsorItem[]> {
  const harnessWall = getPublicPublishedSponsorWall();
  if (harnessWall.length > 0 || (process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production')) {
    return harnessWall;
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await withFastTimeout(
      admin
        .from('public_sponsors_view')
        .select('id, display_name, tier, approved_zone_id, website_url, alt_text, hero_placement_agreed, light_logo_url, dark_logo_url')
        .order('display_order', { ascending: true }),
    );
    if (error || !data) return [];
    return data.map((s) => ({
      id: s.id,
      displayName: s.display_name,
      tier: s.tier as PublishedSponsorItem['tier'],
      approvedZoneId: s.approved_zone_id,
      websiteUrl: s.website_url,
      altText: s.alt_text,
      heroPlacementAgreed: s.hero_placement_agreed,
      lightLogoSrc: s.light_logo_url,
      darkLogoSrc: s.dark_logo_url,
    }));
  } catch {
    return [];
  }
}

export function getZoneBySlug(slug: string): ZoneConfig | null {
  return ZONE_LIST.find((z) => z.id === slug) ?? null;
}

export async function getUserItinerarySessionIds(profileId: string | null): Promise<string[]> {
  if (!profileId) return [];
  const harnessSet = getPublicHarnessStore().itineraries.get(profileId);
  if (harnessSet && harnessSet.size > 0) {
    return Array.from(harnessSet);
  }
  return [];
}

export async function getFaqData() {
  return getPublicHarnessStore().faqs;
}

export interface PublicStoryPanel {
  zoneId: ZoneId;
  panelTitle: string;
  panelTitleHi: string;
  cityLandmark: string;
  cityLandmarkHi: string;
  restorationStatus: 'fractured' | 'in_progress' | 'restored';
  sortOrder: number;
}

const DEFAULT_STORY_PANELS: PublicStoryPanel[] = ZONE_LIST.map((z, idx) => ({
  zoneId: z.id,
  panelTitle: `System ${idx + 1}: ${z.publicName}`,
  panelTitleHi: `प्रणाली ${idx + 1}: ${z.publicNameHi}`,
  cityLandmark: z.cityMapPanel,
  cityLandmarkHi: z.cityMapPanelHi,
  restorationStatus: 'fractured',
  sortOrder: idx + 1,
}));

export async function getStoryPanelsData(): Promise<PublicStoryPanel[]> {
  if (process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production') {
    return DEFAULT_STORY_PANELS;
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await withFastTimeout(
      admin
        .from('story_panels')
        .select('zone_id, panel_title, panel_title_hi, city_landmark, city_landmark_hi, restoration_status, sort_order')
        .eq('edition_id', EDITION_ID)
        .order('sort_order', { ascending: true }),
    );
    if (error || !data || data.length === 0) return DEFAULT_STORY_PANELS;
    return data.map((row) => ({
      zoneId: row.zone_id as ZoneId,
      panelTitle: row.panel_title,
      panelTitleHi: row.panel_title_hi,
      cityLandmark: row.city_landmark,
      cityLandmarkHi: row.city_landmark_hi,
      restorationStatus: row.restoration_status as PublicStoryPanel['restorationStatus'],
      sortOrder: row.sort_order,
    }));
  } catch {
    return DEFAULT_STORY_PANELS;
  }
}

export async function getLegalDocData(slug: 'rules' | 'privacy' | 'terms' | 'refunds') {
  return getPublicHarnessStore().legalDocs[slug];
}
