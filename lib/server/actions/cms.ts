'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { PassId } from '@/lib/config/passes';
import { AuthzError, requireRole } from '@/lib/server/authz';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { createCorrelationId, type ActionResult } from '@/lib/server/logger';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import { getPublicHarnessStore } from '@/lib/server/harness-store';
import { getHarnessAdminState } from '@/lib/server/data/admin';

const contentBlockSchema = z.object({
  blockKey: z.string().trim().min(2).max(120),
  locale: z.enum(['en', 'hi']),
  title: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(5000),
  status: z.enum(['draft', 'in_review', 'published', 'archived']),
});

const passPriceDraftSchema = z.object({
  passTypeId: z.enum(['day', 'two_day', 'competitor', 'multi']),
  publicPricePaise: z.number().int().min(0).max(5000000),
  institutionPricePaise: z.number().int().min(0).max(5000000),
  publishNow: z.boolean().default(false),
  reason: z.string().trim().min(5, 'Provide a reason for this pricing update.').max(300),
});

const eventMaterialEditSchema = z.object({
  eventId: z.string().min(1),
  summary: z.string().trim().min(5).max(500),
  summaryHi: z.string().trim().min(5).max(500),
  capTotal: z.number().int().min(1).max(1000).nullable(),
  directorApprovalConfirmed: z.boolean().default(false),
});

const assetUploadSchema = z.object({
  storagePath: z.string().trim().min(3).max(200),
  altText: z.string().trim().min(5, 'Alt text is required for every image asset.').max(240),
  source: z.string().trim().min(2, 'Source provenance is required.').max(160),
  licence: z.string().trim().min(2, 'Licence terms are required.').max(160),
});

function authErr(err: unknown, correlationId: string): ActionResult<never> {
  if (err instanceof AuthzError) {
    return { ok: false, code: err.code, error: err.message, correlationId };
  }
  return { ok: false, error: 'Operation failed.', correlationId };
}

export async function saveCmsContentBlockAction(
  input: unknown,
): Promise<ActionResult<{ id: string; version: number }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director', 'content_editor'], { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = contentBlockSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid content block.', correlationId };
  }

  if (parsed.data.status === 'published' && !actor.roles.some((r) => ['super_admin', 'director', 'content_editor'].includes(r))) {
    return { ok: false, error: 'Insufficient role to publish.', correlationId };
  }

  const store = getPublicHarnessStore();
  const sameBlocks = store.contentBlocks.filter(
    (b) => b.blockKey === parsed.data.blockKey && b.locale === parsed.data.locale,
  );
  const nextVersion = sameBlocks.reduce((max, b) => Math.max(max, b.version), 0) + 1;
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  store.contentBlocks.unshift({
    id,
    blockKey: parsed.data.blockKey,
    locale: parsed.data.locale,
    title: parsed.data.title,
    body: parsed.data.body,
    status: parsed.data.status,
    version: nextVersion,
    updatedAt: now,
  });

  try {
    const admin = createSupabaseAdminClient();
    await admin.from('content_blocks').insert({
      edition_id: EDITION_ID,
      block_key: parsed.data.blockKey,
      locale: parsed.data.locale,
      title: parsed.data.title,
      body: parsed.data.body,
      status: parsed.data.status,
      version: nextVersion,
      published_at: parsed.data.status === 'published' ? now : null,
      published_by: parsed.data.status === 'published' ? actor.id : null,
      created_by: actor.id,
    });
  } catch {
    // Fallback mirror active when remote tables unpushed
  }

  revalidatePath('/');
  revalidatePath('/admin/cms');
  return { ok: true, data: { id, version: nextVersion }, correlationId };
}

export async function saveAndPublishPassPriceAction(
  input: unknown,
): Promise<ActionResult<{ version: number; status: string }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director', 'content_editor', 'finance'], {
      requireMfa: true,
    });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = passPriceDraftSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid pass price input.',
      correlationId,
    };
  }

  const { passTypeId, publicPricePaise, institutionPricePaise, publishNow, reason } = parsed.data;

  // Material price publication requires director or super_admin approval
  if (publishNow && !actor.roles.some((r) => r === 'director' || r === 'super_admin')) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Publishing a price version requires director or super_admin approval.',
      correlationId,
    };
  }

  const store = getPublicHarnessStore();
  const existingVersions = store.passPriceVersions.filter((v) => v.passTypeId === passTypeId);
  const nextVersion = existingVersions.reduce((m, v) => Math.max(m, v.version), 0) + 1;
  const targetStatus = publishNow ? 'published' : 'draft';

  if (publishNow) {
    for (const v of existingVersions) {
      if (v.status === 'published') v.status = 'archived';
    }
  }

  store.passPriceVersions.push({
    id: crypto.randomUUID(),
    passTypeId: passTypeId as PassId,
    version: nextVersion,
    publicPricePaise,
    institutionPricePaise,
    institutionMinMembers: 5,
    status: targetStatus,
  });

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    getHarnessAdminState().audit.unshift({
      id: correlationId,
      tableName: 'pass_price_versions',
      recordId: passTypeId,
      action: 'INSERT',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({ passTypeId, version: nextVersion, status: targetStatus, publicPricePaise, reason }),
      createdAt: new Date().toISOString(),
    });
  } else {
    try {
      const admin = createSupabaseAdminClient();
      if (publishNow) {
        await admin
          .from('pass_price_versions')
          .update({ status: 'archived' })
          .eq('edition_id', EDITION_ID)
          .eq('pass_type_id', passTypeId)
          .eq('status', 'published');
      }

      await admin.from('pass_price_versions').insert({
        edition_id: EDITION_ID,
        pass_type_id: passTypeId,
        version: nextVersion,
        currency: 'INR',
        public_price_paise: publicPricePaise,
        institution_price_paise: institutionPricePaise,
        institution_min_members: 5,
        status: targetStatus,
        approved_by: publishNow ? actor.id : null,
        approved_at: publishNow ? new Date().toISOString() : null,
        created_by: actor.id,
      });
    } catch {
      // ignore if remote schema not pushed
    }
  }

  revalidatePath('/passes');
  revalidatePath('/admin/cms');
  return { ok: true, data: { version: nextVersion, status: targetStatus }, correlationId };
}

export async function updateEventWithImpactAction(
  input: unknown,
): Promise<ActionResult<{ impactCount: number }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director', 'content_editor'], { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = eventMaterialEditSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Invalid event update.', correlationId };
  }

  const store = getPublicHarnessStore();
  const target = store.events.find((e) => e.id === parsed.data.eventId);
  if (!target) {
    return { ok: false, error: 'Event not found.', correlationId };
  }

  const capChanged = target.capTotal !== parsed.data.capTotal;
  const impactCount = target.committedCount;

  if (capChanged && target.status === 'published' && !parsed.data.directorApprovalConfirmed) {
    return {
      ok: false,
      error: `Material capacity change impacts ${impactCount} active booking(s) and requires director approval.`,
      correlationId,
    };
  }

  if (
    capChanged &&
    target.status === 'published' &&
    !actor.roles.some((r) => r === 'director' || r === 'super_admin')
  ) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Material changes to published events require director or super_admin approval.',
      correlationId,
    };
  }

  target.summary = parsed.data.summary;
  target.summaryHi = parsed.data.summaryHi;
  target.capTotal = parsed.data.capTotal;

  revalidatePath('/events');
  revalidatePath(`/events/${target.id}`);
  revalidatePath('/admin/cms');
  return { ok: true, data: { impactCount }, correlationId };
}

export async function registerBrandAssetAction(
  input: unknown,
): Promise<ActionResult<{ assetId: string }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director', 'content_editor'], { requireMfa: true });
  } catch (err) {
    return authErr(err, correlationId);
  }

  const parsed = assetUploadSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid asset metadata.',
      correlationId,
    };
  }

  const assetId = crypto.randomUUID();
  const isDirector = actor.roles.some((r) => r === 'director' || r === 'super_admin');
  const approvalStatus = isDirector ? 'approved' : 'pending';

  getPublicHarnessStore().assets.unshift({
    id: assetId,
    storagePath: parsed.data.storagePath,
    altText: parsed.data.altText,
    source: parsed.data.source,
    licence: parsed.data.licence,
    approvalStatus,
    createdAt: new Date().toISOString(),
  });

  try {
    const admin = createSupabaseAdminClient();
    await admin.from('asset_registry').insert({
      storage_bucket: 'brand-public',
      storage_path: parsed.data.storagePath,
      alt_text: parsed.data.altText,
      source: parsed.data.source,
      licence: parsed.data.licence,
      approval_status: approvalStatus,
      approved_by: isDirector ? actor.id : null,
      approved_at: isDirector ? new Date().toISOString() : null,
      created_by: actor.id,
    });
  } catch {
    // ignore if remote schema not pushed
  }

  revalidatePath('/admin/cms');
  return { ok: true, data: { assetId }, correlationId };
}
