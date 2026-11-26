'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import type { AppRole } from '@/lib/database.types';
import { STAFF_ROLES } from '@/lib/domain/roles';
import { requireRole, AuthzError } from '@/lib/server/authz';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import {
  createCorrelationId,
  logServerEvent,
  maskEmail,
  type ActionResult,
} from '@/lib/server/logger';
import { getHarnessAdminState } from '@/lib/server/data/admin';
import { getPublicHarnessStore } from '@/lib/server/harness-store';

const grantRoleSchema = z.object({
  targetUserId: z.string().uuid('Select a valid user.'),
  role: z.enum(STAFF_ROLES as unknown as [AppRole, ...AppRole[]]),
  reason: z.string().trim().min(5, 'Provide a clear reason (minimum 5 characters).').max(300),
  expiresAt: z.string().optional().default(''),
});

const revokeRoleSchema = z.object({
  assignmentId: z.string().min(1),
  reason: z.string().trim().min(5, 'Provide a clear revocation reason (minimum 5 characters).').max(300),
});

const toggleFlagSchema = z.object({
  key: z.enum([
    'immersive_enabled',
    'paid_sales_enabled',
    'volunteer_web_intake_enabled',
    'esports_sales_enabled',
    'public_results_enabled',
    'franchise_names_enabled',
  ]),
  enabled: z.boolean(),
  reason: z.string().trim().min(5, 'A documented reason (min 5 characters) is required for flag changes.').max(300),
});

const csvExportSchema = z.object({
  module: z.enum(['users', 'audit', 'interest']),
  maskPii: z.boolean().default(true),
});

function formatAuthzFailure(err: unknown, correlationId: string): ActionResult<never> {
  if (err instanceof AuthzError) {
    return { ok: false, code: err.code, error: err.message, correlationId };
  }
  return { ok: false, error: 'Operation failed.', correlationId };
}

export async function grantStaffRoleAction(
  input: unknown,
): Promise<ActionResult<{ assignmentId: string }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director'], { requireMfa: true });
  } catch (err) {
    return formatAuthzFailure(err, correlationId);
  }

  const parsed = grantRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid role assignment payload.',
      correlationId,
    };
  }

  if (parsed.data.role === 'super_admin' && !actor.roles.includes('super_admin')) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Only an existing super_admin may grant super_admin.',
      correlationId,
    };
  }

  const expiresIso = parsed.data.expiresAt ? new Date(parsed.data.expiresAt).toISOString() : null;

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const state = getHarnessAdminState();
    const assignmentId = `harness-${Date.now()}`;
    state.roles.push({
      assignmentId,
      userId: parsed.data.targetUserId,
      email: 'participant.demo@institution.edu.in',
      role: parsed.data.role,
      reason: parsed.data.reason,
      expiresAt: expiresIso,
    });
    state.audit.unshift({
      id: correlationId,
      tableName: 'role_assignments',
      recordId: parsed.data.targetUserId,
      action: 'INSERT',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({ role: parsed.data.role, reason: parsed.data.reason }),
      createdAt: new Date().toISOString(),
    });
    revalidatePath('/admin/users');
    revalidatePath('/admin/audit');
    return { ok: true, data: { assignmentId }, correlationId };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from('role_assignments')
      .insert({
        user_id: parsed.data.targetUserId,
        role: parsed.data.role,
        reason: parsed.data.reason,
        granted_by: actor.id,
        expires_at: expiresIso,
        created_by: actor.id,
      })
      .select('id')
      .single();

    if (error || !data) {
      return {
        ok: false,
        error: error?.message ?? 'Unable to grant role.',
        correlationId,
      };
    }

    await admin.from('audit_log').insert({
      table_name: 'role_assignments',
      record_id: data.id,
      action: 'INSERT',
      actor_id: actor.id,
      correlation_id: correlationId,
      after_data: {
        user_id: parsed.data.targetUserId,
        role: parsed.data.role,
        reason: parsed.data.reason,
        expires_at: expiresIso,
      },
    });

    revalidatePath('/admin/users');
    revalidatePath('/admin/audit');
    return { ok: true, data: { assignmentId: data.id }, correlationId };
  } catch (err) {
    logServerEvent('error', 'grant_role_exception', correlationId, {
      actorId: actor.id,
      reason: err instanceof Error ? err.message : 'unknown',
    });
    return { ok: false, error: 'Database error while granting role.', correlationId };
  }
}

export async function revokeStaffRoleAction(input: unknown): Promise<ActionResult<void>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director'], { requireMfa: true });
  } catch (err) {
    return formatAuthzFailure(err, correlationId);
  }

  const parsed = revokeRoleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid revocation payload.',
      correlationId,
    };
  }

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const state = getHarnessAdminState();
    state.roles = state.roles.filter((r) => r.assignmentId !== parsed.data.assignmentId);
    state.audit.unshift({
      id: correlationId,
      tableName: 'role_assignments',
      recordId: parsed.data.assignmentId,
      action: 'UPDATE',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({ revoked: true, reason: parsed.data.reason }),
      createdAt: new Date().toISOString(),
    });
    revalidatePath('/admin/users');
    revalidatePath('/admin/audit');
    return { ok: true, data: undefined, correlationId };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { error } = await admin
      .from('role_assignments')
      .update({
        revoked_at: new Date().toISOString(),
        revoked_by: actor.id,
        revoke_reason: parsed.data.reason,
      })
      .eq('id', parsed.data.assignmentId);

    if (error) {
      return { ok: false, error: error.message, correlationId };
    }

    await admin.from('audit_log').insert({
      table_name: 'role_assignments',
      record_id: parsed.data.assignmentId,
      action: 'UPDATE',
      actor_id: actor.id,
      correlation_id: correlationId,
      after_data: { revoked: true, reason: parsed.data.reason },
    });

    revalidatePath('/admin/users');
    revalidatePath('/admin/audit');
    return { ok: true, data: undefined, correlationId };
  } catch {
    return { ok: false, error: 'Unable to revoke role.', correlationId };
  }
}

export async function toggleFeatureFlagAction(input: unknown): Promise<ActionResult<void>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(['super_admin', 'director'], { requireMfa: true });
  } catch (err) {
    return formatAuthzFailure(err, correlationId);
  }

  const parsed = toggleFlagSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Invalid flag change.',
      correlationId,
    };
  }

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const state = getHarnessAdminState();
    const prev = state.flags[parsed.data.key];
    state.flags[parsed.data.key] = parsed.data.enabled;
    state.audit.unshift({
      id: correlationId,
      tableName: 'feature_flags',
      recordId: parsed.data.key,
      action: 'UPDATE',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({
        before: prev,
        after: parsed.data.enabled,
        reason: parsed.data.reason,
      }),
      createdAt: new Date().toISOString(),
    });
    revalidatePath('/admin/flags');
    revalidatePath('/admin/audit');
    return { ok: true, data: undefined, correlationId };
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data: existing } = await admin
      .from('feature_flags')
      .select('enabled')
      .eq('key', parsed.data.key)
      .maybeSingle();

    const { error } = await admin
      .from('feature_flags')
      .update({
        enabled: parsed.data.enabled,
        updated_reason: parsed.data.reason,
        updated_by: actor.id,
      })
      .eq('key', parsed.data.key);

    if (error) {
      return { ok: false, error: error.message, correlationId };
    }

    await admin.from('audit_log').insert({
      table_name: 'feature_flags',
      record_id: parsed.data.key,
      action: 'UPDATE',
      actor_id: actor.id,
      correlation_id: correlationId,
      before_data: existing ? { enabled: existing.enabled } : null,
      after_data: { enabled: parsed.data.enabled, reason: parsed.data.reason },
    });

    revalidatePath('/admin/flags');
    revalidatePath('/admin/audit');
    return { ok: true, data: undefined, correlationId };
  } catch {
    return { ok: false, error: 'Unable to update feature flag.', correlationId };
  }
}

function csvCell(val: string | number | null | undefined): string {
  const s = String(val ?? '');
  const escaped = s.replaceAll('"', '""');
  return `"${escaped}"`;
}

export async function exportAdminCsvAction(
  input: unknown,
): Promise<ActionResult<{ filename: string; csv: string; rowCount: number }>> {
  const correlationId = createCorrelationId();
  let actor;
  try {
    actor = await requireRole(STAFF_ROLES, { requireMfa: true });
  } catch (err) {
    return formatAuthzFailure(err, correlationId);
  }

  const parsed = csvExportSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: 'Invalid export request.', correlationId };
  }

  const { module, maskPii } = parsed.data;
  const lines: string[] = [];

  if (module === 'users') {
    lines.push('id,email,full_name,account_types,created_at');
    if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
      const email = maskPii ? maskEmail(actor.email) : actor.email;
      lines.push(
        [
          csvCell(actor.id),
          csvCell(email),
          csvCell(actor.fullName || 'Harness Operator'),
          csvCell(actor.accountTypes.join(';')),
          csvCell(new Date().toISOString()),
        ].join(','),
      );
    } else {
      const admin = createSupabaseAdminClient();
      const { data } = await admin
        .from('profiles')
        .select('id, email, full_name, account_types, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      for (const row of data ?? []) {
        const email = maskPii ? maskEmail(row.email) : row.email;
        lines.push(
          [
            csvCell(row.id),
            csvCell(email),
            csvCell(row.full_name),
            csvCell((row.account_types ?? []).join(';')),
            csvCell(row.created_at),
          ].join(','),
        );
      }
    }
  } else if (module === 'interest') {
    lines.push(
      'id,full_name,email,applicant_role,institution_name,categories,preferred_dates,outbox_status,marketing_opt_in,created_at',
    );
    if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
      for (const row of getPublicHarnessStore().interestRegistrations) {
        const email = maskPii ? maskEmail(row.email) : row.email;
        lines.push(
          [
            csvCell(row.id),
            csvCell(row.fullName),
            csvCell(email),
            csvCell(row.applicantRole),
            csvCell(row.institutionName ?? ''),
            csvCell(row.categoriesOfInterest.join(';')),
            csvCell(row.preferredDates.join(';')),
            csvCell(row.outboxStatus),
            csvCell(String(row.marketingOptIn)),
            csvCell(row.createdAt),
          ].join(','),
        );
      }
    } else {
      const admin = createSupabaseAdminClient();
      const { data } = await admin
        .from('interest_registrations')
        .select(
          'id, full_name, email, applicant_role, institution_name, categories_of_interest, preferred_dates, marketing_opt_in, created_at',
        )
        .order('created_at', { ascending: false })
        .limit(1000);
      for (const row of data ?? []) {
        const email = maskPii ? maskEmail(row.email) : row.email;
        lines.push(
          [
            csvCell(row.id),
            csvCell(row.full_name),
            csvCell(email),
            csvCell(row.applicant_role),
            csvCell(row.institution_name ?? ''),
            csvCell((row.categories_of_interest ?? []).join(';')),
            csvCell((row.preferred_dates ?? []).join(';')),
            csvCell('queued'),
            csvCell(String(row.marketing_opt_in)),
            csvCell(row.created_at),
          ].join(','),
        );
      }
    }
  } else {
    lines.push('id,table_name,record_id,action,actor_id,correlation_id,created_at');
    if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
      for (const row of getHarnessAdminState().audit) {
        lines.push(
          [
            csvCell(row.id),
            csvCell(row.tableName),
            csvCell(row.recordId),
            csvCell(row.action),
            csvCell(row.actorId),
            csvCell(row.correlationId),
            csvCell(row.createdAt),
          ].join(','),
        );
      }
    } else {
      const admin = createSupabaseAdminClient();
      const { data } = await admin
        .from('audit_log')
        .select('id, table_name, record_id, action, actor_id, correlation_id, created_at')
        .order('created_at', { ascending: false })
        .limit(500);
      for (const row of data ?? []) {
        lines.push(
          [
            csvCell(row.id),
            csvCell(row.table_name),
            csvCell(row.record_id),
            csvCell(row.action),
            csvCell(row.actor_id),
            csvCell(row.correlation_id),
            csvCell(row.created_at),
          ].join(','),
        );
      }
    }
  }

  const rowCount = Math.max(0, lines.length - 1);

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    getHarnessAdminState().audit.unshift({
      id: correlationId,
      tableName: 'csv_export',
      recordId: module,
      action: 'INSERT',
      actorId: actor.id,
      correlationId,
      summary: JSON.stringify({ module, rowCount, maskPii }),
      createdAt: new Date().toISOString(),
    });
  } else {
    try {
      const admin = createSupabaseAdminClient();
      await admin.from('audit_log').insert({
        table_name: 'csv_export',
        record_id: module,
        action: 'INSERT',
        actor_id: actor.id,
        correlation_id: correlationId,
        after_data: { module, rowCount, maskPii, exportedAt: new Date().toISOString() },
      });
    } catch {
      // ignore if DB unpushed
    }
  }

  return {
    ok: true,
    data: {
      filename: `sinverse-${module}-${new Date().toISOString().slice(0, 10)}.csv`,
      csv: lines.join('\n'),
      rowCount,
    },
    correlationId,
  };
}
