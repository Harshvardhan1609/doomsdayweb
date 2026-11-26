import { PASS_LIST, type PassId } from '@/lib/config/passes';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import type { AuthenticatedActor, CmsDashboardData } from '@/lib/domain/types';
import { getPublicHarnessStore } from '@/lib/server/harness-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { getAllEventsData } from '@/lib/server/data/public';

export type { CmsDashboardData };

export async function getCmsDashboardData(actor: AuthenticatedActor): Promise<CmsDashboardData> {
  const store = getPublicHarnessStore();
  const canPublishMaterial = actor.roles.some((r) => r === 'director' || r === 'super_admin');
  const labelByPass = new Map(PASS_LIST.map((p) => [p.id, p.publicName]));

  if (!(actor.isTestHarness && process.env.NODE_ENV !== 'production')) {
    try {
      const admin = createSupabaseAdminClient();
      const [{ data: blocks }, { data: prices }, { data: assets }, events] = await Promise.all([
        admin
          .from('content_blocks')
          .select('id, block_key, locale, title, body, status, version, updated_at')
          .eq('edition_id', EDITION_ID)
          .order('updated_at', { ascending: false })
          .limit(50),
        admin
          .from('pass_price_versions')
          .select('id, pass_type_id, version, public_price_paise, institution_price_paise, institution_min_members, status')
          .eq('edition_id', EDITION_ID)
          .order('version', { ascending: false }),
        admin
          .from('asset_registry')
          .select('id, storage_path, alt_text, source, licence, approval_status, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
        getAllEventsData(),
      ]);

      if (prices && prices.length > 0) {
        return {
          contentBlocks:
            blocks?.map((b) => ({
              id: b.id,
              blockKey: b.block_key,
              locale: b.locale,
              title: b.title,
              body: b.body,
              status: b.status,
              version: b.version,
              updatedAt: b.updated_at,
            })) ?? store.contentBlocks,
          passVersions: prices.map((p) => ({
            id: p.id,
            passTypeId: p.pass_type_id as PassId,
            version: p.version,
            publicPricePaise: p.public_price_paise,
            institutionPricePaise: p.institution_price_paise,
            institutionMinMembers: p.institution_min_members,
            status: p.status as 'draft' | 'published' | 'archived',
            label: labelByPass.get(p.pass_type_id as PassId) ?? p.pass_type_id,
          })),
          events,
          assets:
            assets?.map((a) => ({
              id: a.id,
              storagePath: a.storage_path,
              altText: a.alt_text,
              source: a.source,
              licence: a.licence,
              approvalStatus: a.approval_status === 'approved' ? 'approved' : 'pending',
              createdAt: a.created_at,
            })) ?? store.assets,
          canPublishMaterial,
        };
      }
    } catch {
      // Fallback to harness store when DB tables are not yet pushed
    }
  }

  return {
    contentBlocks: store.contentBlocks,
    passVersions: store.passPriceVersions
      .slice()
      .sort((a, b) => b.version - a.version)
      .map((p) => ({
        ...p,
        label: labelByPass.get(p.passTypeId) ?? p.passTypeId,
      })),
    events: store.events,
    assets: store.assets,
    canPublishMaterial,
  };
}
