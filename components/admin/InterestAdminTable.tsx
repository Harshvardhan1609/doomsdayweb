'use client';

import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { InterestAdminSnapshot } from '@/lib/domain/types';
import { CsvExportButton } from '@/components/admin/CsvExportButton';
import { EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export function InterestAdminTable({ snapshot }: { snapshot: InterestAdminSnapshot }) {
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.records.filter((row) => {
      if (roleFilter !== 'all' && row.applicantRole !== roleFilter) return false;
      if (!q) return true;
      return (
        row.fullName.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        (row.institutionName ?? '').toLowerCase().includes(q) ||
        row.categoriesOfInterest.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [snapshot.records, query, roleFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wide text-gold-500 uppercase">
            Pre-Release Interest Registrations
          </h1>
          <p className="mt-1 text-sm text-gold-400">
            Idempotent leads collected from <code>/register</code> with transactional outbox queue state.
          </p>
        </div>
        <CsvExportButton module="interest" label="Export Interest CSV (PII masked)" />
      </div>

      {/* Aggregate Counters */}
      <div className="grid gap-4 md:grid-cols-2">
        <GlassPanel>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gold-400">
            Demand by Role ({snapshot.records.length} total unique emails)
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {snapshot.byRole.length === 0 ? (
              <span className="text-xs text-gold-400">No submissions recorded yet.</span>
            ) : (
              snapshot.byRole.map((item) => (
                <StatusPill key={item.role} tone="success">
                  {item.role}: {item.count}
                </StatusPill>
              ))
            )}
          </div>
        </GlassPanel>

        <GlassPanel>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gold-400">
            Top Requested Categories
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {snapshot.byCategory.length === 0 ? (
              <span className="text-xs text-gold-400">No category preferences yet.</span>
            ) : (
              snapshot.byCategory.slice(0, 8).map((item) => (
                <StatusPill key={item.category} tone="proposed">
                  {item.category}: {item.count}
                </StatusPill>
              ))
            )}
          </div>
        </GlassPanel>
      </div>

      {/* Search & Filter */}
      <GlassPanel>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gold-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search interest registrations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by name, email, institution, or category..."
              className="w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 py-2 pr-3 pl-9 text-sm text-white"
            />
          </div>
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-[4px] border border-gold-500/30 bg-obsidian-950/80 px-3 py-2 text-sm text-white"
          >
            <option value="all">All roles</option>
            <option value="visitor">Visitor</option>
            <option value="student">Student</option>
            <option value="captain">Captain</option>
            <option value="faculty">Faculty</option>
            <option value="vendor">Vendor</option>
            <option value="sponsor">Sponsor</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No matching interest records"
            description="Public submissions made on /register appear here immediately."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-gold-500/20 text-gold-400 uppercase">
                  <th className="py-2 pr-3">Name</th>
                  <th className="py-2 pr-3">Email</th>
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 pr-3">Categories</th>
                  <th className="py-2 pr-3">Outbox</th>
                  <th className="py-2">Opt-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold-500/10 text-white">
                {filtered.map((row) => (
                  <tr key={row.id}>
                    <td className="py-2.5 pr-3 font-medium">
                      {row.fullName}
                      {row.institutionName && (
                        <div className="text-[11px] text-gold-400">{row.institutionName}</div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-gold-300">{row.email}</td>
                    <td className="py-2.5 pr-3 capitalize">{row.applicantRole}</td>
                    <td className="py-2.5 pr-3 text-gold-400">
                      {row.categoriesOfInterest.join(', ') || 'General'}
                    </td>
                    <td className="py-2.5 pr-3">
                      <StatusPill tone="proposed">{row.outboxStatus}</StatusPill>
                    </td>
                    <td className="py-2.5">{row.marketingOptIn ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
