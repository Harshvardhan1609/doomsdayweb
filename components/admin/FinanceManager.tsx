'use client';

import { useState, useTransition } from 'react';
import { AlertTriangle, Download, RefreshCw } from 'lucide-react';
import { Button, GlassPanel, StatusPill } from '@/components/ui';
import { formatInrFromPaise } from '@/lib/domain/tickets';
import type { FinanceAdminSnapshot } from '@/lib/server/data/finance';
import {
  decideRefundAction,
  exportFinanceLedgerCsvAction,
  runFinanceReconciliationAction,
} from '@/lib/server/actions/payments';

export function FinanceManager({
  initialSnapshot,
  currentActorId,
}: {
  initialSnapshot: FinanceAdminSnapshot;
  currentActorId: string;
}) {
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const capturedGross = snapshot.orders
    .filter((o) => o.paymentStatus === 'captured' || o.paymentStatus === 'settled')
    .reduce((sum, o) => sum + o.totalPaise, 0);
  const settledNet = snapshot.settlements.reduce((sum, s) => sum + s.netPaise, 0);
  const exceptionOrders = snapshot.orders.filter((o) => o.paymentStatus === 'refund_pending');

  async function handleExportCsv() {
    const res = await exportFinanceLedgerCsvAction();
    if (!res.ok) return;
    const blob = new Blob([res.csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'sinverse-finance-ledger.csv';
    link.click();
    URL.revokeObjectURL(url);
    setFeedback('Finance ledger CSV exported (recorded to audit_log).');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-h1">Finance, Ledger &amp; Refunds</h1>
          <p className="type-small text-gold-400">
            Append-only INR paise ledger · Provider mode:{' '}
            <span className="font-mono text-white">{snapshot.runtimeMode}</span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const res = await runFinanceReconciliationAction();
                if (res.report) {
                  setSnapshot((prev) => ({ ...prev, lastReconciliation: res.report ?? null }));
                }
                setFeedback(res.message);
              })
            }
          >
            <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Run Provider Reconciliation
          </Button>
          <Button type="button" variant="ghost" onClick={handleExportCsv}>
            <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Export Ledger CSV
          </Button>
        </div>
      </div>

      {/* Explicit Tax Invoice Config Blocker */}
      <div
        role="note"
        data-testid="tax-invoice-blocker"
        className="flex items-start gap-3 rounded-[4px] border border-warning/60 bg-obsidian-950 p-4 text-xs"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
        <div>
          <p className="font-semibold text-warning">GST / Tax Invoice PDF Generation Blocked</p>
          <p className="mt-1 text-gold-300">{snapshot.taxInvoiceBlockedReason}</p>
        </div>
      </div>

      {feedback && (
        <div role="status" className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GlassPanel className="space-y-1">
          <p className="text-xs text-gold-400">Orders Total</p>
          <p className="text-2xl font-bold text-white tabular-nums">{snapshot.orders.length}</p>
        </GlassPanel>
        <GlassPanel className="space-y-1">
          <p className="text-xs text-gold-400">Captured Gross (INR)</p>
          <p className="text-2xl font-bold text-emerald-300 tabular-nums">
            {formatInrFromPaise(capturedGross)}
          </p>
        </GlassPanel>
        <GlassPanel className="space-y-1">
          <p className="text-xs text-gold-400">Settled Net (INR)</p>
          <p className="text-2xl font-bold text-white tabular-nums">
            {formatInrFromPaise(settledNet)}
          </p>
        </GlassPanel>
        <GlassPanel className="space-y-1">
          <p className="text-xs text-gold-400">Exception Queue (refund_pending)</p>
          <p className="text-2xl font-bold text-warning tabular-nums">{exceptionOrders.length}</p>
        </GlassPanel>
      </div>

      {/* Maker/Checker Refunds Queue */}
      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">
          Refund Approvals (2-Person Maker / Checker Required)
        </h2>
        {snapshot.refunds.length === 0 ? (
          <p className="text-xs text-gold-400">No refund requests on record.</p>
        ) : (
          <div className="space-y-2">
            {snapshot.refunds.map((ref) => {
              const isSelfMaker = ref.requestedBy === currentActorId;
              const isResolved = ref.makerCheckerStatus === 'approved' || ref.makerCheckerStatus === 'rejected';
              return (
                <div
                  key={ref.id}
                  data-testid={`refund-row-${ref.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-white">
                        {formatInrFromPaise(ref.amountPaise)}
                      </span>
                      <StatusPill
                        tone={
                          ref.makerCheckerStatus === 'approved'
                            ? 'success'
                            : ref.makerCheckerStatus === 'rejected'
                              ? 'danger'
                              : 'warning'
                        }
                      >
                        {ref.makerCheckerStatus} · {ref.status}
                      </StatusPill>
                    </div>
                    <p className="text-gold-400">
                      Order: {ref.orderId.slice(0, 8)} · Reason: {ref.reason}
                      {ref.providerRefundId ? ` · Razorpay Refund: ${ref.providerRefundId}` : ''}
                    </p>
                    {isSelfMaker && !isResolved && (
                      <p className="text-warning">
                        Maker/checker rule: you initiated this request, so a second Finance/Director approver must sign off.
                      </p>
                    )}
                  </div>

                  {!isResolved && (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={isPending || isSelfMaker}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await decideRefundAction({
                              refundId: ref.id,
                              decision: 'approved',
                            });
                            if (res.ok) {
                              setSnapshot((prev) => ({
                                ...prev,
                                refunds: prev.refunds.map((r) =>
                                  r.id === ref.id
                                    ? { ...r, makerCheckerStatus: 'approved', status: 'settled' }
                                    : r,
                                ),
                              }));
                            }
                            setFeedback(res.message);
                          })
                        }
                      >
                        Checker Approve &amp; Revoke QR
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        disabled={isPending || isSelfMaker}
                        onClick={() =>
                          startTransition(async () => {
                            const res = await decideRefundAction({
                              refundId: ref.id,
                              decision: 'rejected',
                            });
                            if (res.ok) {
                              setSnapshot((prev) => ({
                                ...prev,
                                refunds: prev.refunds.map((r) =>
                                  r.id === ref.id
                                    ? { ...r, makerCheckerStatus: 'rejected', status: 'rejected' }
                                    : r,
                                ),
                              }));
                            }
                            setFeedback(res.message);
                          })
                        }
                      >
                        Checker Reject
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GlassPanel>

      {/* Reconciliation & Orders Table */}
      {snapshot.lastReconciliation && (
        <GlassPanel className="space-y-2 text-xs">
          <h2 className="type-h3 text-gold-300">Latest Reconciliation Report</h2>
          <p className="text-gold-400">
            Ran at {snapshot.lastReconciliation.ranAt} · Anomalies:{' '}
            {snapshot.lastReconciliation.anomalies.length}
          </p>
          {snapshot.lastReconciliation.anomalies.map((a, i) => (
            <div key={i} className="rounded-[2px] border border-warning/50 bg-obsidian-950 p-2 text-warning">
              [{a.kind}] {a.referenceId}: {a.details}
            </div>
          ))}
        </GlassPanel>
      )}

      <GlassPanel className="space-y-3">
        <h2 className="type-h3 text-gold-300">Orders &amp; Append-Only Ledger</h2>
        {snapshot.orders.length === 0 ? (
          <p className="text-xs text-gold-400">No orders recorded yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {snapshot.orders.slice(0, 25).map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3"
              >
                <div>
                  <p className="font-semibold text-white">
                    {o.buyerName} ({o.buyerEmail}) · {o.passTypeId}
                  </p>
                  <p className="font-mono text-gold-400">
                    Order {o.id.slice(0, 8)} · Provider {o.providerOrderId}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-white">
                    {formatInrFromPaise(o.totalPaise)}
                  </span>
                  <StatusPill
                    tone={
                      o.paymentStatus === 'captured' || o.paymentStatus === 'settled'
                        ? 'success'
                        : o.paymentStatus === 'refund_pending' || o.paymentStatus === 'refunded'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {o.paymentStatus}
                  </StatusPill>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
