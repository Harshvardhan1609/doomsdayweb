'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, Download, Search, Upload } from 'lucide-react';
import type { AdminRegistrationsSnapshot } from '@/lib/domain/types';
import {
  adminCsvImportRegistrationsAction,
  adminReviewApplicationAction,
  exportRegistrationsCsvAction,
} from '@/lib/server/actions/registration';
import { Button, EmptyState, GlassPanel, StatusPill } from '@/components/ui';

export function RegistrationsManager({
  snapshot,
}: {
  snapshot: AdminRegistrationsSnapshot;
}) {
  const router = useRouter();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [flowFilter, setFlowFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  // CSV Import Dry-Run State
  const [csvText, setCsvText] = useState('full_name,email,pass_type_id\n');
  const [dryRunReport, setDryRunReport] = useState<{
    validCount: number;
    duplicateEmails: string[];
    errors: string[];
    importedCount: number;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snapshot.applications.filter((app) => {
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (flowFilter !== 'all' && app.flowType !== flowFilter) return false;
      if (!q) return true;
      return (
        app.applicantName.toLowerCase().includes(q) ||
        app.applicantEmail.toLowerCase().includes(q) ||
        (app.institutionName ?? '').toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)
      );
    });
  }, [snapshot.applications, statusFilter, flowFilter, query]);

  async function handleReview(
    applicationId: string,
    decision: 'eligibility_review' | 'approve_and_hold' | 'request_changes' | 'waitlist' | 'decline',
  ) {
    setFeedback(null);
    const res = await adminReviewApplicationAction({
      applicationId,
      decision,
      notes: notesById[applicationId] ?? '',
    });
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error });
      return;
    }
    setFeedback({
      ok: true,
      msg: `Updated ${applicationId.slice(0, 8)} -> status "${res.data.application.status}".`,
    });
    router.refresh();
  }

  async function handleCsvImport(dryRun: boolean) {
    setFeedback(null);
    const res = await adminCsvImportRegistrationsAction({ csvText, dryRun });
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error });
      return;
    }
    setDryRunReport(res.data);
    if (!dryRun) {
      setFeedback({
        ok: true,
        msg: `Imported ${res.data.importedCount} validated row(s); skipped ${res.data.duplicateEmails.length} duplicate(s).`,
      });
      router.refresh();
    }
  }

  async function handleExportRoster() {
    const res = await exportRegistrationsCsvAction({ maskPii: true });
    if (!res.ok) {
      setFeedback({ ok: false, msg: res.error });
      return;
    }
    const blob = new Blob([res.data.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.data.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setFeedback({
      ok: true,
      msg: `Exported ${res.data.rowCount} registration(s) with masked PII & audit_log entry.`,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-wide text-gold-500 uppercase">
            Registrations Queue, Holds &amp; Waitlist
          </h1>
          <p className="mt-1 text-sm text-gold-400">
            Review eligibility, consents, institutional min-5 rosters, atomic holds, and validated CSV imports.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={handleExportRoster}>
          <Download className="h-4 w-4 text-gold-300" aria-hidden="true" />
          Export Verified Roster CSV
        </Button>
      </div>

      {/* Live Day Capacities + Duplicate Alert */}
      <div className="grid gap-4 md:grid-cols-3">
        <GlassPanel>
          <div className="text-xs text-gold-400 uppercase">Day 1 Remaining (of 800)</div>
          <div className="mt-1 font-mono text-xl font-semibold text-emerald-300">
            {snapshot.bucketRemaining['day-2026-12-24'] ?? 800}
          </div>
        </GlassPanel>
        <GlassPanel>
          <div className="text-xs text-gold-400 uppercase">Day 2 Remaining (of 800)</div>
          <div className="mt-1 font-mono text-xl font-semibold text-emerald-300">
            {snapshot.bucketRemaining['day-2026-12-25'] ?? 800}
          </div>
        </GlassPanel>
        <GlassPanel>
          <div className="text-xs text-gold-400 uppercase">Paid Launch Status</div>
          <div className="mt-1 text-xs font-semibold text-white">
            {snapshot.paidSalesEnabled
              ? 'LIVE CHECKOUT OPEN'
              : 'Paid sales OFF — held status awaits launch gate approval'}
          </div>
        </GlassPanel>
      </div>

      {snapshot.duplicateGroups.length > 0 && (
        <div
          role="note"
          className="flex items-center gap-2 rounded-[4px] border border-warning/50 bg-obsidian-950 p-3 text-xs text-warning"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Duplicate applicant email(s) detected: {snapshot.duplicateGroups.map((g) => g.email).join(', ')}
          </span>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          data-testid="admin-reg-feedback"
          className={`flex items-center gap-2 rounded-[4px] border px-4 py-3 text-sm ${
            feedback.ok
              ? 'border-emerald-500/40 bg-emerald-900/30 text-emerald-200'
              : 'border-sin-red-500/60 bg-sin-red-700/20 text-white'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{feedback.msg}</span>
        </div>
      )}

      {/* Status Queue Tabs & Search */}
      <GlassPanel className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {['all', 'draft', 'submitted', 'eligibility_review', 'changes_requested', 'held', 'waitlisted', 'declined'].map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-[2px] border px-2.5 py-1 font-mono text-[11px] uppercase ${
                  statusFilter === st
                    ? 'border-emerald-400 bg-emerald-900/50 text-white'
                    : 'border-obsidian-600 bg-obsidian-950 text-gold-400 hover:text-white'
                }`}
              >
                {st}
              </button>
            ),
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gold-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search applications"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by applicant name, email, or institution..."
              className="w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950 py-2 pr-3 pl-9 text-sm text-white"
            />
          </div>
          <select
            aria-label="Filter by flow"
            value={flowFilter}
            onChange={(e) => setFlowFilter(e.target.value)}
            className="rounded-[4px] border border-gold-500/30 bg-obsidian-950 px-3 py-2 text-sm text-white"
          >
            <option value="all">All flows</option>
            <option value="visitor">Visitor</option>
            <option value="student">Student</option>
            <option value="delegation">Institution Delegation</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="No applications match this queue filter"
            description="Submitted drafts and delegation rosters appear here immediately."
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((app) => (
              <div
                key={app.id}
                data-testid={`reg-row-${app.id}`}
                className="rounded-[4px] border border-obsidian-600 bg-obsidian-950/80 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">{app.applicantName}</span>
                      <span className="font-mono text-gold-300">{app.applicantEmail}</span>
                      <StatusPill tone={app.status === 'held' ? 'success' : 'proposed'}>
                        {app.status}
                      </StatusPill>
                      <span className="font-mono text-gold-400">Draft v{app.draftVersion}</span>
                    </div>
                    <p className="mt-1 text-gold-400">
                      Flow: <strong className="text-white">{app.flowType}</strong> · Tier:{' '}
                      <strong className="text-white">{app.passTypeId}</strong> · Total:{' '}
                      <strong className="text-emerald-300">
                        ₹{Math.round(app.computedTotalPaise / 100).toLocaleString('en-IN')}
                      </strong>{' '}
                      · Consent: {app.guardianConsentStatus}
                      {app.flowType === 'delegation' && ` · Delegates: ${app.delegationMembers.length}`}
                    </p>
                    {app.selectedEvents.length > 0 && (
                      <p className="mt-1 text-gold-300">Categories: {app.selectedEvents.join(', ')}</p>
                    )}
                    {app.missingItems.length > 0 && (
                      <p className="mt-1 text-warning">Missing: {app.missingItems.join(' | ')}</p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-obsidian-700 pt-3">
                  <input
                    type="text"
                    placeholder="Reviewer note / decline reason..."
                    value={notesById[app.id] ?? ''}
                    onChange={(e) => setNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))}
                    className="min-w-[200px] flex-1 rounded-[4px] border border-gold-500/25 bg-obsidian-900 px-2.5 py-1.5 text-xs text-white"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleReview(app.id, 'approve_and_hold')}
                  >
                    Approve &amp; Create Hold
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleReview(app.id, 'request_changes')}
                  >
                    Request Changes
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => handleReview(app.id, 'waitlist')}
                  >
                    Waitlist
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => handleReview(app.id, 'decline')}
                  >
                    Decline
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>

      {/* Validated CSV Import (Dry Run first, no silent overwrite) */}
      <GlassPanel className="space-y-3">
        <div className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-gold-500 uppercase">
            Validated CSV Import (Dry-Run Required; No Silent Overwrite)
          </h2>
        </div>
        <textarea
          rows={4}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          aria-label="CSV registration batch input"
          className="w-full rounded-[4px] border border-gold-500/30 bg-obsidian-950 p-3 font-mono text-xs text-white"
        />
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="secondary" onClick={() => handleCsvImport(true)}>
            Run Dry-Run Validation
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!dryRunReport || dryRunReport.validCount === 0}
            onClick={() => handleCsvImport(false)}
          >
            Commit Valid Rows
          </Button>
        </div>
        {dryRunReport && (
          <p className="text-xs text-gold-300">
            Valid: {dryRunReport.validCount} · Duplicates skipped: {dryRunReport.duplicateEmails.length} · Errors:{' '}
            {dryRunReport.errors.length}
          </p>
        )}
      </GlassPanel>
    </div>
  );
}
