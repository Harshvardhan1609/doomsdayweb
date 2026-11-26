'use client';

import { useState, type ReactNode } from 'react';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table';
import { ArrowUpDown, ChevronLeft, ChevronRight, Columns3 } from 'lucide-react';
import { Button, EmptyState, ErrorState, Input, Skeleton } from '@/components/ui';

export interface DataTableProps<TData extends { id: string }> {
  columns: ColumnDef<TData, unknown>[];
  data: TData[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange?: (nextPage: number) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  loading?: boolean;
  errorMessage?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  enableRowSelection?: boolean;
  toolbarExtra?: ReactNode;
  bulkActions?: (selectedRows: TData[]) => ReactNode;
}

export function DataTable<TData extends { id: string }>({
  columns,
  data,
  totalCount,
  page,
  pageSize,
  onPageChange,
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  loading = false,
  errorMessage = null,
  emptyTitle = 'No records found',
  emptyDescription = 'No rows match the current filter criteria.',
  enableRowSelection = false,
  toolbarExtra,
  bulkActions,
}: DataTableProps<TData>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});
  const [showColumnMenu, setShowColumnMenu] = useState(false);

  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => row.id,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
    },
    enableRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const selectedRows = table.getSelectedRowModel().rows.map((r) => r.original);
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  if (errorMessage) {
    return <ErrorState title="Unable to load table" description={errorMessage} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {onSearchChange && (
            <div className="w-64">
              <label className="sr-only" htmlFor="datatable-search">
                {searchPlaceholder}
              </label>
              <Input
                id="datatable-search"
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={searchPlaceholder}
              />
            </div>
          )}
          {toolbarExtra}
        </div>

        <div className="relative flex items-center gap-2">
          {enableRowSelection && selectedRows.length > 0 && bulkActions && (
            <div className="flex items-center gap-2">{bulkActions(selectedRows)}</div>
          )}
          <Button
            variant="secondary"
            onClick={() => setShowColumnMenu((prev) => !prev)}
            aria-expanded={showColumnMenu}
          >
            <Columns3 className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            Columns
          </Button>
          {showColumnMenu && (
            <div className="absolute top-12 right-0 z-20 w-52 rounded-[4px] border border-gold-500/40 bg-obsidian-900 p-3 shadow-xl">
              <p className="type-micro mb-2 text-gold-400">Toggle columns</p>
              {table
                .getAllColumns()
                .filter((col) => col.getCanHide())
                .map((col) => (
                  <label
                    key={col.id}
                    className="flex min-h-[36px] cursor-pointer items-center gap-2 text-[13px] text-white"
                  >
                    <input
                      type="checkbox"
                      checked={col.getIsVisible()}
                      onChange={col.getToggleVisibilityHandler()}
                      className="accent-emerald-500"
                    />
                    <span>{col.id}</span>
                  </label>
                ))}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : data.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="overflow-x-auto rounded-[4px] border border-obsidian-600 bg-obsidian-950">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead className="border-b border-obsidian-600 bg-emerald-900/40 font-mono text-[12px] tracking-[0.06em] text-gold-300 uppercase">
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} className="px-4 py-3 font-medium">
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex cursor-pointer items-center gap-1.5 hover:text-white"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3.5 w-3.5 text-gold-400" strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-obsidian-600/70">
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-obsidian-800/60">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-top text-white">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-gold-400">
        <span>
          Page {page} of {totalPages} · {totalCount} total row(s)
        </span>
        {onPageChange && (
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
              Prev
            </Button>
            <Button
              variant="secondary"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
              <ChevronRight className="h-4 w-4 text-gold-300" strokeWidth={1.5} aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
