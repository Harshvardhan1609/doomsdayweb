import type { AppRole } from '@/lib/database.types';
import type {
  AdminAuditRow,
  AdminFlagRow,
  AdminUserRow,
  AuthenticatedActor,
} from '@/lib/domain/types';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { DEFAULT_FEATURE_FLAGS, type FeatureFlags } from '@/lib/config/flags';

export type { AdminAuditRow, AdminFlagRow, AdminUserRow };

export interface EditionOverviewData {
  edition: {
    slug: string;
    name: string;
    lifecycleStatus: string;
    venueConfirmed: boolean;
    startsAt: string;
    endsAt: string;
    deadlineConfig: Record<string, string>;
  } | null;
  launchGates: Array<{
    id: string;
    slug: string;
    name: string;
    dueAt: string;
    status: string;
    evidence: string | null;
  }>;
}

// Non-production test harness in-memory store used strictly when E2E_TEST_HARNESS === '1'
const harnessState = {
  flags: { ...DEFAULT_FEATURE_FLAGS } as Record<string, boolean>,
  roles: [] as Array<{
    assignmentId: string;
    userId: string;
    email: string;
    role: AppRole;
    reason: string;
    expiresAt: string | null;
  }>,
  audit: [] as AdminAuditRow[],
};

export function getHarnessAdminState() {
  return harnessState;
}

export async function getAdminUsersPage(params: {
  actor: AuthenticatedActor;
  page: number;
  pageSize: number;
  search?: string;
}): Promise<{ rows: AdminUserRow[]; total: number }> {
  const { actor, page, pageSize, search = '' } = params;

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const baseUsers: AdminUserRow[] = [
      {
        id: actor.id,
        email: actor.email,
        fullName: actor.fullName || 'Harness Operator',
        accountTypes: actor.accountTypes,
        roles: actor.roles.map((r, i) => ({
          assignmentId: `harness-role-${i}`,
          role: r,
          reason: 'Harness session role',
          expiresAt: null,
        })),
        createdAt: '2026-11-26T00:00:00.000Z',
      },
      {
        id: '11111111-1111-4111-8111-111111111111',
        email: 'participant.demo@institution.edu.in',
        fullName: 'Aarav Sharma',
        accountTypes: ['student'],
        roles: harnessState.roles
          .filter((r) => r.userId === '11111111-1111-4111-8111-111111111111')
          .map((r) => ({
            assignmentId: r.assignmentId,
            role: r.role,
            reason: r.reason,
            expiresAt: r.expiresAt,
          })),
        createdAt: '2026-11-26T00:00:00.000Z',
      },
    ];
    const filtered = search.trim()
      ? baseUsers.filter(
          (u) =>
            u.email.toLowerCase().includes(search.toLowerCase()) ||
            u.fullName.toLowerCase().includes(search.toLowerCase()),
        )
      : baseUsers;
    return { rows: filtered, total: filtered.length };
  }

  try {
    const admin = createSupabaseAdminClient();
    const from = Math.max(0, (page - 1) * pageSize);
    const to = from + pageSize - 1;

    let query = admin
      .from('profiles')
      .select('id, email, full_name, account_types, created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (search.trim()) {
      const safe = search.trim().replace(/[%_,]/g, '');
      query = query.or(`email.ilike.%${safe}%,full_name.ilike.%${safe}%`);
    }

    const { data: profiles, count, error } = await query;
    if (error || !profiles) return { rows: [], total: 0 };

    const ids = profiles.map((p) => p.id);
    const { data: roles } = ids.length
      ? await admin
          .from('role_assignments')
          .select('id, user_id, role, reason, expires_at')
          .in('user_id', ids)
          .is('revoked_at', null)
      : { data: [] };

    const roleMap = new Map<string, AdminUserRow['roles']>();
    for (const r of roles ?? []) {
      const list = roleMap.get(r.user_id) ?? [];
      list.push({
        assignmentId: r.id,
        role: r.role,
        reason: r.reason,
        expiresAt: r.expires_at,
      });
      roleMap.set(r.user_id, list);
    }

    return {
      rows: profiles.map((p) => ({
        id: p.id,
        email: p.email,
        fullName: p.full_name,
        accountTypes: p.account_types ?? [],
        roles: roleMap.get(p.id) ?? [],
        createdAt: p.created_at,
      })),
      total: count ?? profiles.length,
    };
  } catch {
    return { rows: [], total: 0 };
  }
}

export async function getAdminFlags(actor: AuthenticatedActor): Promise<AdminFlagRow[]> {
  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    return (Object.keys(DEFAULT_FEATURE_FLAGS) as Array<keyof FeatureFlags>).map((key) => ({
      key,
      enabled: Boolean(harnessState.flags[key]),
      description: `Control gate for ${key}`,
      updatedReason: 'Harness state',
      updatedAt: '2026-11-26T00:00:00.000Z',
    }));
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin
      .from('feature_flags')
      .select('key, enabled, description, updated_reason, updated_at')
      .order('key', { ascending: true });

    if (error || !data || data.length === 0) {
      return (Object.keys(DEFAULT_FEATURE_FLAGS) as Array<keyof FeatureFlags>).map((key) => ({
        key,
        enabled: DEFAULT_FEATURE_FLAGS[key],
        description: `Fail-closed default for ${key}`,
        updatedReason: 'Default config (DB unseeded)',
        updatedAt: '2026-11-26T00:00:00.000Z',
      }));
    }

    return data.map((row) => ({
      key: row.key as keyof FeatureFlags,
      enabled: row.enabled,
      description: row.description,
      updatedReason: row.updated_reason,
      updatedAt: row.updated_at,
    }));
  } catch {
    return [];
  }
}

export async function getAdminAuditPage(params: {
  actor: AuthenticatedActor;
  page: number;
  pageSize: number;
  tableFilter?: string;
}): Promise<{ rows: AdminAuditRow[]; total: number }> {
  const { actor, page, pageSize, tableFilter = '' } = params;

  if (actor.isTestHarness && process.env.NODE_ENV !== 'production') {
    const filtered = tableFilter
      ? harnessState.audit.filter((a) => a.tableName === tableFilter)
      : harnessState.audit;
    return { rows: filtered, total: filtered.length };
  }

  try {
    const admin = createSupabaseAdminClient();
    const from = Math.max(0, (page - 1) * pageSize);
    const to = from + pageSize - 1;

    let query = admin
      .from('audit_log')
      .select('id, table_name, record_id, action, actor_id, correlation_id, after_data, created_at', {
        count: 'exact',
      })
      .order('created_at', { ascending: false })
      .range(from, to);

    if (tableFilter.trim()) {
      query = query.eq('table_name', tableFilter.trim());
    }

    const { data, count, error } = await query;
    if (error || !data) return { rows: [], total: 0 };

    return {
      rows: data.map((r) => ({
        id: r.id,
        tableName: r.table_name,
        recordId: r.record_id,
        action: r.action,
        actorId: r.actor_id,
        correlationId: r.correlation_id,
        summary: r.after_data ? JSON.stringify(r.after_data).slice(0, 120) : '',
        createdAt: r.created_at,
      })),
      total: count ?? data.length,
    };
  } catch {
    return { rows: [], total: 0 };
  }
}

export async function getAdminEditionOverview(): Promise<EditionOverviewData> {
  try {
    const admin = createSupabaseAdminClient();
    const [{ data: editions }, { data: gates }] = await Promise.all([
      admin
        .from('festival_editions')
        .select('slug, name, lifecycle_status, venue_confirmed, starts_at, ends_at, deadline_config')
        .limit(1),
      admin
        .from('launch_gates')
        .select('id, slug, name, due_at, status, evidence')
        .order('due_at', { ascending: true }),
    ]);

    const ed = editions?.[0];
    return {
      edition: ed
        ? {
            slug: ed.slug,
            name: ed.name,
            lifecycleStatus: ed.lifecycle_status,
            venueConfirmed: ed.venue_confirmed,
            startsAt: ed.starts_at,
            endsAt: ed.ends_at,
            deadlineConfig: (ed.deadline_config as Record<string, string>) ?? {},
          }
        : null,
      launchGates: (gates ?? []).map((g) => ({
        id: g.id,
        slug: g.slug,
        name: g.name,
        dueAt: g.due_at,
        status: g.status,
        evidence: g.evidence,
      })),
    };
  } catch {
    return { edition: null, launchGates: [] };
  }
}
