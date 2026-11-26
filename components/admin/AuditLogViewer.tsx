'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ColumnDef } from '@tanstack/react-table';
import type { AdminAuditRow } from '@/lib/domain/types';
import { formatIST } from '@/lib/config/time';
import { StatusPill } from '@/components/ui';
import { DataTable } from './DataTable';
import { CsvExportButton } from './CsvExportButton';

export function AuditLogViewer({
  rows,
  total,
  page,
  pageSize,
}: {
  rows: AdminAuditRow[];
  total: number;
  page: number;
  pageSize: number;
}) {
  const router = useRouter();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter(
      (r) =>
        r.tableName.toLowerCase().includes(q) ||
        r.correlationId.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q),
    );
  }, [rows, search]);

  const columns: ColumnDef<AdminAuditRow, unknown>[] = [
    {
      id: 'timestamp',
      header: 'Timestamp (IST)',
      accessorFn: (r) => r.createdAt,
      cell: ({ row }) => (
        <span className="font-mono text-[12px] text-gold-300">
          {formatIST(row.original.createdAt, 'datetime')}
        </span>
      ),
    },
    {
      id: 'table',
      header: 'Table',
      accessorFn: (r) => r.tableName,
      cell: ({ row }) => (
        <span className="font-mono text-[12px] text-white">{row.original.tableName}</span>
      ),
    },
    {
      id: 'action',
      header: 'Action',
      accessorFn: (r) => r.action,
      cell: ({ row }) => <StatusPill tone="proposed">{row.original.action}</StatusPill>,
    },
    {
      id: 'correlation',
      header: 'Correlation ID',
      accessorFn: (r) => r.correlationId,
      cell: ({ row }) => (
        <span className="font-mono text-[11px] text-gold-400">
          {row.original.correlationId.slice(0, 12)}
        </span>
      ),
    },
    {
      id: 'summary',
      header: 'Change Summary',
      accessorFn: (r) => r.summary,
      cell: ({ row }) => (
        <span className="font-mono text-[11px] break-all text-gold-300">
          {row.original.summary || '—'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-h2">AUDIT LOG</h1>
          <p className="type-small text-gold-400">
            Append-only log covering roles, feature flags, prices, capacity, statuses, money, exports, and restricted tables.
          </p>
        </div>
        <CsvExportButton module="audit" label="Export Audit CSV" />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        totalCount={total}
        page={page}
        pageSize={pageSize}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Filter table, correlation ID..."
        onPageChange={(next) => router.push(`/admin/audit?page=${next}`)}
      />
    </div>
  );
}
