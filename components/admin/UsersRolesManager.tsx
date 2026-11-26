'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import { ShieldPlus, Trash2 } from 'lucide-react';
import type { AppRole } from '@/lib/database.types';
import { STAFF_ROLES } from '@/lib/domain/roles';
import type { AdminUserRow } from '@/lib/domain/types';
import { grantStaffRoleAction, revokeStaffRoleAction } from '@/lib/server/actions/admin';
import { maskEmail } from '@/lib/domain/pii';
import {
  Button,
  Dialog,
  Field,
  FieldError,
  Input,
  Label,
  Select,
  StatusPill,
} from '@/components/ui';
import { DataTable } from './DataTable';
import { CsvExportButton } from './CsvExportButton';

export function UsersRolesManager({
  rows,
  total,
  page,
  pageSize,
  canGrantRoles,
}: {
  rows: AdminUserRow[];
  total: number;
  page: number;
  pageSize: number;
  canGrantRoles: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [grantUser, setGrantUser] = useState<AdminUserRow | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole>('registration');
  const [reason, setReason] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.email.toLowerCase().includes(q) ||
        r.fullName.toLowerCase().includes(q) ||
        r.roles.some((role) => role.role.includes(q)),
    );
  }, [rows, search]);

  async function handleGrantSubmit(e: FormEvent) {
    e.preventDefault();
    if (!grantUser) return;
    setSaving(true);
    setError(null);

    const res = await grantStaffRoleAction({
      targetUserId: grantUser.id,
      role: selectedRole,
      reason,
      expiresAt,
    });
    setSaving(false);

    if (!res.ok) {
      setError(`${res.error} (Ref: ${res.correlationId.slice(0, 8)})`);
      return;
    }

    setGrantUser(null);
    setReason('');
    setExpiresAt('');
    router.refresh();
  }

  async function handleRevoke(assignmentId: string) {
    setError(null);
    const res = await revokeStaffRoleAction({
      assignmentId,
      reason: 'Revoked via admin users console',
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.refresh();
  }

  const columns: ColumnDef<AdminUserRow, unknown>[] = [
    {
      id: 'user',
      header: 'Participant / Staff',
      accessorFn: (row) => row.fullName || row.email,
      cell: ({ row }) => (
        <div className="space-y-0.5">
          <p className="font-medium text-white">{row.original.fullName || 'Unnamed user'}</p>
          <p className="font-mono text-[12px] text-gold-400">
            {maskEmail(row.original.email)}
          </p>
        </div>
      ),
    },
    {
      id: 'accountTypes',
      header: 'Account Types',
      accessorFn: (row) => row.accountTypes.join(', '),
      cell: ({ row }) => (
        <div className="flex flex-wrap gap-1">
          {row.original.accountTypes.length > 0 ? (
            row.original.accountTypes.map((t) => (
              <StatusPill key={t} tone="neutral">
                {t}
              </StatusPill>
            ))
          ) : (
            <span className="text-gold-400">—</span>
          )}
        </div>
      ),
    },
    {
      id: 'roles',
      header: 'Active Staff Roles',
      accessorFn: (row) => row.roles.map((r) => r.role).join(', '),
      cell: ({ row }) => (
        <div className="flex flex-wrap items-center gap-2">
          {row.original.roles.length === 0 ? (
            <span className="text-gold-400">Participant only</span>
          ) : (
            row.original.roles.map((r) => (
              <span
                key={r.assignmentId}
                className="inline-flex items-center gap-1.5 rounded-[2px] border border-emerald-400/50 bg-emerald-900/50 px-2 py-1 font-mono text-[11px] text-emerald-200"
              >
                {r.role}
                {canGrantRoles && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(r.assignmentId)}
                    aria-label={`Revoke ${r.role}`}
                    className="cursor-pointer text-gold-300 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  </button>
                )}
              </span>
            ))
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) =>
        canGrantRoles ? (
          <Button
            variant="secondary"
            onClick={() => {
              setGrantUser(row.original);
              setError(null);
            }}
          >
            <ShieldPlus className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            Grant role
          </Button>
        ) : (
          <span className="text-[12px] text-gold-400">Read only</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-h2">USERS &amp; ROLES</h1>
          <p className="type-small text-gold-400">
            Staff roles require super_admin or director approval, documented reason, and AAL2 verification.
          </p>
        </div>
        <CsvExportButton module="users" />
      </div>

      {error && <FieldError message={error} />}

      <DataTable
        columns={columns}
        data={filtered}
        totalCount={total}
        page={page}
        pageSize={pageSize}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter users or roles..."
        onPageChange={(next) => router.push(`/admin/users?page=${next}`)}
      />

      <Dialog
        open={Boolean(grantUser)}
        onClose={() => setGrantUser(null)}
        title="Grant Staff Role"
        description={
          grantUser
            ? `Assign a scoped operational role to ${grantUser.fullName || maskEmail(grantUser.email)}.`
            : undefined
        }
      >
        <form onSubmit={handleGrantSubmit} className="space-y-4">
          {error && <FieldError message={error} />}
          <Field>
            <Label htmlFor="grant-role-select" requiredMark>
              Role
            </Label>
            <Select
              id="grant-role-select"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as AppRole)}
            >
              {STAFF_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </Field>

          <Field>
            <Label htmlFor="grant-role-reason" requiredMark>
              Audit reason (required)
            </Label>
            <Input
              id="grant-role-reason"
              required
              minLength={5}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Assigned registration desk lead for Dec 2026"
            />
          </Field>

          <Field>
            <Label htmlFor="grant-role-expiry">Optional expiry date</Label>
            <Input
              id="grant-role-expiry"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </Field>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setGrantUser(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              Confirm grant
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
