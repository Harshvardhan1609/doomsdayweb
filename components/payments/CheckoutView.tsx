'use client';

import { useEffect, useState, useTransition } from 'react';
import Script from 'next/script';
import { Lock, ShieldCheck } from 'lucide-react';
import { Button, ButtonLink, GlassPanel, StatusPill } from '@/components/ui';
import { formatInrFromPaise } from '@/lib/domain/tickets';
import type { PaidLaunchGateEvaluation } from '@/lib/payments/gates';
import type { OrderRecord } from '@/lib/server/payments-store';
import {
  createCheckoutOrderAction,
  getOrderFulfillmentStatusAction,
  simulateSandboxCheckoutPaymentAction,
} from '@/lib/server/actions/payments';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export interface CheckoutLineItem {
  label: string;
  passTitle: string;
  quantity: number;
  unitPaise: number;
  lineTotalPaise: number;
}

export function CheckoutView({
  applicationId,
  applicantEmail,
  applicantName,
  passTitle,
  serverTotalPaise,
  termsVersion,
  lineItems,
  reservationExpiresAt,
  gateEvaluation,
  runtimeMode,
  initialOrder,
}: {
  applicationId: string;
  applicantEmail: string;
  applicantName: string;
  passTitle: string;
  serverTotalPaise: number;
  termsVersion: number;
  lineItems: CheckoutLineItem[];
  reservationExpiresAt: string | null;
  gateEvaluation: PaidLaunchGateEvaluation;
  runtimeMode: 'razorpay_live' | 'razorpay_test' | 'sandbox';
  initialOrder: OrderRecord | null;
}) {
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [order, setOrder] = useState<OrderRecord | null>(initialOrder);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [provisionalPolling, setProvisionalPolling] = useState(false);
  const [fulfilledTicketCode, setFulfilledTicketCode] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!provisionalPolling || !order) return;
    let active = true;
    const interval = setInterval(async () => {
      const res = await getOrderFulfillmentStatusAction(order.id);
      if (!active || !res.ok) return;
      if (res.paymentStatus === 'captured' || res.paymentStatus === 'settled') {
        setOrder((prev) => (prev ? { ...prev, paymentStatus: 'captured' } : prev));
        setFulfilledTicketCode(res.ticketCode ?? null);
        setStatusMessage(`Payment verified! Ticket ${res.ticketCode ?? ''} issued.`);
        setProvisionalPolling(false);
      } else if (res.paymentStatus === 'refund_pending') {
        setOrder((prev) => (prev ? { ...prev, paymentStatus: 'refund_pending' } : prev));
        setStatusMessage(
          'Hold expired prior to settlement and inventory is full; marked refund_pending automatically.',
        );
        setProvisionalPolling(false);
      } else if (res.paymentStatus === 'failed') {
        setOrder((prev) => (prev ? { ...prev, paymentStatus: 'failed' } : prev));
        setStatusMessage('Payment failed. You may start a fresh checkout attempt while your hold lasts.');
        setProvisionalPolling(false);
      }
    }, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [provisionalPolling, order]);

  async function handleStartHostedCheckout() {
    setStatusMessage(null);
    startTransition(async () => {
      const created = await createCheckoutOrderAction({
        applicationId,
        acceptedTermsVersion: termsVersion,
      });

      if (!created.ok || !created.order) {
        setStatusMessage(created.message ?? 'Checkout initialization failed.');
        return;
      }

      setOrder(created.order);

      if (created.order.checkoutKeyId && window.Razorpay) {
        const rzp = new window.Razorpay({
          key: created.order.checkoutKeyId,
          amount: created.order.totalPaise,
          currency: 'INR',
          name: 'SINVERSE DOOMSDAY',
          description: passTitle,
          order_id: created.order.providerOrderId,
          prefill: {
            name: applicantName,
            email: applicantEmail,
          },
          theme: { color: '#055e43' },
          handler: () => {
            setProvisionalPolling(true);
            setStatusMessage('Confirming your payment with signed server webhook...');
          },
          modal: {
            ondismiss: () => {
              setStatusMessage('Hosted checkout closed before completion.');
            },
          },
        });
        rzp.open();
      } else {
        setStatusMessage(
          `Server order ${created.order.providerOrderId} initialized in ${created.order.providerMode} mode.`,
        );
      }
    });
  }

  async function handleSandboxWebhook(outcome: 'paid' | 'failed') {
    if (!order) return;
    setStatusMessage('Confirming your payment via signed server webhook...');
    setProvisionalPolling(true);
    startTransition(async () => {
      const res = await simulateSandboxCheckoutPaymentAction({
        orderId: order.id,
        outcome,
      });
      setProvisionalPolling(false);
      if (res.ticketCode) {
        setFulfilledTicketCode(res.ticketCode);
      }
      setOrder((prev) =>
        prev
          ? {
              ...prev,
              paymentStatus:
                res.status === 'captured' || res.status === 'refund_pending' || res.status === 'failed'
                  ? res.status
                  : prev.paymentStatus,
            }
          : prev,
      );
      setStatusMessage(res.message ?? null);
    });
  }

  const isPaid = order?.paymentStatus === 'captured' || order?.paymentStatus === 'settled';
  const isRefundPending = order?.paymentStatus === 'refund_pending';

  return (
    <div className="protocol-container max-w-3xl space-y-6 py-10">
      {runtimeMode !== 'sandbox' && (
        <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      )}

      <header className="space-y-2 border-b border-obsidian-600 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={gateEvaluation.allowed ? 'success' : 'warning'}>
            {gateEvaluation.allowed ? 'LAUNCH GATES VERIFIED' : 'PAID CHECKOUT LOCKED'}
          </StatusPill>
          <StatusPill tone="neutral">MODE: {runtimeMode.toUpperCase()}</StatusPill>
        </div>
        <h1 className="type-h1">Hosted Pass Checkout</h1>
        <p className="type-small text-gold-400">
          24–25 December 2026 · Jodhpur · Prices strictly verified on server in INR paise.
        </p>
      </header>

      {!gateEvaluation.allowed && (
        <div data-testid="launch-gates-blocked-banner">
          <GlassPanel className="space-y-2 border-warning/60">
            <div className="flex items-center gap-2 text-warning">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <h2 className="type-h3">Paid Checkout Gated Until Director Launch Approval</h2>
            </div>
            <p className="text-xs text-gold-300">
              Paid orders are strictly blocked server-side until `paid_sales_enabled` is true and all 5 required launch gates carry approved evidence:
            </p>
            <ul className="space-y-1 text-xs text-gold-400">
              {gateEvaluation.gates.map((g) => (
                <li key={g.slug}>
                  • {g.name}: <span className="font-mono text-white">{g.status}</span>{' '}
                  {g.hasEvidence ? '(evidence attached)' : '(evidence missing)'}
                </li>
              ))}
            </ul>
          </GlassPanel>
        </div>
      )}

      <GlassPanel className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-obsidian-700 pb-3">
          <div>
            <h2 className="type-h3 text-gold-300">Order Summary</h2>
            <p className="text-xs text-gold-400">
              Application {applicationId.slice(0, 8)} ·{' '}
              {reservationExpiresAt ? `Hold valid until ${reservationExpiresAt}` : 'Hold active'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gold-400">Payable Total (INR)</p>
            <p data-testid="server-payable-total" className="text-2xl font-bold text-white tabular-nums">
              {formatInrFromPaise(serverTotalPaise)}
            </p>
          </div>
        </div>

        <ul className="space-y-2 text-sm">
          {lineItems.map((item, idx) => (
            <li
              key={`${item.label}-${idx}`}
              className="flex items-center justify-between rounded-[4px] border border-obsidian-700 bg-obsidian-950 px-3 py-2"
            >
              <div>
                <p className="font-medium text-white">{item.label}</p>
                <p className="text-xs text-gold-400">
                  {item.passTitle} · Qty {item.quantity} × {formatInrFromPaise(item.unitPaise)}
                </p>
              </div>
              <span className="font-mono font-semibold text-gold-300">
                {formatInrFromPaise(item.lineTotalPaise)}
              </span>
            </li>
          ))}
        </ul>

        <label className="flex items-start gap-2 rounded-[4px] border border-obsidian-700 bg-obsidian-950 p-3 text-xs text-gold-300">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-500"
          />
          <span>
            I accept Terms &amp; Refund Policy v{termsVersion} (INR hosted checkout via Razorpay; we never collect card numbers, CVV, or UPI PINs directly, and manual payment screenshots are never accepted as proof).
          </span>
        </label>

        {statusMessage && (
          <div
            role="status"
            data-testid="checkout-status-message"
            className="rounded-[4px] border border-emerald-500/40 bg-obsidian-950 p-3 text-sm text-emerald-200"
          >
            {statusMessage}
          </div>
        )}

        {provisionalPolling && (
          <div className="flex items-center gap-2 text-xs text-gold-300">
            <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span>Confirming your payment... awaiting signed server webhook confirmation.</span>
          </div>
        )}

        {!isPaid && !isRefundPending && (
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="primary"
              disabled={!gateEvaluation.allowed || !termsAccepted || isPending}
              onClick={handleStartHostedCheckout}
            >
              {order
                ? runtimeMode === 'sandbox'
                  ? 'Order Ready Below'
                  : 'Re-open Hosted Razorpay Checkout'
                : 'Proceed to Hosted Checkout'}
            </Button>

            {order && runtimeMode === 'sandbox' && gateEvaluation.allowed && (
              <>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={isPending}
                  onClick={() => handleSandboxWebhook('paid')}
                >
                  Simulate Signed Webhook: Paid
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isPending}
                  onClick={() => handleSandboxWebhook('failed')}
                >
                  Simulate Signed Webhook: Failed
                </Button>
              </>
            )}
          </div>
        )}

        {isPaid && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-emerald-500/50 bg-obsidian-950 p-4">
            <div>
              <p className="font-semibold text-emerald-300">
                Order Captured &amp; Festival Pass Issued
              </p>
              <p className="font-mono text-xs text-gold-300">
                Ticket ID: {fulfilledTicketCode ?? 'Available in Dashboard'}
              </p>
            </div>
            <ButtonLink href="/dashboard" variant="primary">
              View Digital Pass &amp; QR
            </ButtonLink>
          </div>
        )}

        {isRefundPending && (
          <div className="rounded-[4px] border border-warning/60 bg-obsidian-950 p-4 text-xs text-warning">
            Your seat hold expired before payment captured and festival inventory filled. Your payment was recorded safely without overselling and marked `refund_pending` for refund return.
          </div>
        )}
      </GlassPanel>
    </div>
  );
}
