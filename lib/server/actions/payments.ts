'use server';

import { revalidatePath } from 'next/cache';
import type { PassId } from '@/lib/config/passes';
import { requireRole, requireUser } from '@/lib/server/authz';
import { enforceRateLimit } from '@/lib/server/rate-limit';
import { razorpayAdapter, signWebhookBodyWithSecret } from '@/lib/payments/razorpay';
import {
  approveOrRejectRefundChecker,
  createServerCheckoutOrder,
  getPaymentsHarnessStore,
  processRazorpayWebhookRaw,
  requestRefundMaker,
  runPaymentReconciliation,
  transferUserPassTicket,
  upgradeUserPassTicket,
  type FinanceReconciliationReport,
  type OrderRecord,
} from '@/lib/server/payments-store';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { logServerEvent } from '@/lib/server/logger';

export async function createCheckoutOrderAction(params: {
  applicationId: string;
  acceptedTermsVersion: number;
}): Promise<{ ok: boolean; order?: OrderRecord; message?: string }> {
  const actor = await requireUser();
  const correlationId = crypto.randomUUID();

  const rl = await enforceRateLimit(`checkout_create:${actor.id}`, 20, 300, correlationId);
  if (!rl.allowed) {
    return { ok: false, message: 'Too many checkout attempts. Please wait a moment.' };
  }

  const result = await createServerCheckoutOrder({
    actorId: actor.id,
    actorEmail: actor.email,
    actorName: actor.fullName || actor.email,
    applicationId: params.applicationId,
    acceptedTermsVersion: params.acceptedTermsVersion,
  });

  if (!result.ok || !result.order) {
    return { ok: false, message: result.errorMessage ?? 'Unable to initialize checkout.' };
  }

  revalidatePath(`/checkout/${params.applicationId}`);
  revalidatePath('/dashboard');
  return { ok: true, order: result.order };
}

/**
 * Deterministic sandbox test payment executor (only permitted when Razorpay adapter is in 'sandbox' mode).
 * Sends a real raw-body HMAC-SHA256 webhook payload through `processRazorpayWebhookRaw`.
 */
export async function simulateSandboxCheckoutPaymentAction(params: {
  orderId: string;
  outcome: 'paid' | 'failed';
}): Promise<{ ok: boolean; status: string; ticketCode?: string; message?: string }> {
  const actor = await requireUser();
  if (razorpayAdapter.getMode() !== 'sandbox') {
    return {
      ok: false,
      status: 'error',
      message: 'Sandbox simulation is disabled when Razorpay API credentials are active.',
    };
  }

  const payStore = getPaymentsHarnessStore();
  const order = payStore.orders.find((o) => o.id === params.orderId && o.buyerProfileId === actor.id);
  if (!order) {
    return { ok: false, status: 'error', message: 'Order not found for your account.' };
  }

  const eventId = `evt_sbx_${order.id.slice(0, 8)}_${params.outcome}`;
  const paymentId = `pay_sbx_${order.id.slice(0, 10)}`;
  const rawBody = JSON.stringify({
    entity: 'event',
    event: params.outcome === 'paid' ? 'order.paid' : 'payment.failed',
    payload: {
      payment: {
        entity: {
          id: paymentId,
          order_id: order.providerOrderId,
          amount: order.totalPaise,
          currency: 'INR',
          status: params.outcome === 'paid' ? 'captured' : 'failed',
        },
      },
      order: {
        entity: {
          id: order.providerOrderId,
          amount: order.totalPaise,
          currency: 'INR',
        },
      },
    },
  });

  const signature = signWebhookBodyWithSecret(rawBody);
  const webhookRes = await processRazorpayWebhookRaw({
    rawBody,
    signatureHeader: signature,
    eventIdHeader: eventId,
  });

  revalidatePath(`/checkout/${order.applicationId}`);
  revalidatePath('/dashboard');
  revalidatePath('/admin/finance');

  if (!webhookRes.ok) {
    return { ok: false, status: 'error', message: webhookRes.errorMessage };
  }

  if (webhookRes.refundPending) {
    return {
      ok: true,
      status: 'refund_pending',
      message: 'Hold expired prior to settlement and capacity is full. Automatic refund_pending initiated.',
    };
  }

  return {
    ok: true,
    status: params.outcome === 'paid' ? 'captured' : 'failed',
    ticketCode: webhookRes.ticketCode,
    message:
      params.outcome === 'paid'
        ? `Webhook verified & ticket ${webhookRes.ticketCode ?? ''} issued.`
        : 'Sandbox payment failure recorded cleanly.',
  };
}

export async function getOrderFulfillmentStatusAction(orderId: string): Promise<{
  ok: boolean;
  paymentStatus: string;
  ticketCode?: string | null;
}> {
  const actor = await requireUser();
  const payStore = getPaymentsHarnessStore();
  const order = payStore.orders.find((o) => o.id === orderId && o.buyerProfileId === actor.id);
  if (!order) {
    return { ok: false, paymentStatus: 'not_found' };
  }

  const activeTicket = payStore.tickets.find(
    (t) => t.orderId === order.id && (t.status === 'issued' || t.status === 'active'),
  );

  return {
    ok: true,
    paymentStatus: order.paymentStatus,
    ticketCode: activeTicket?.ticketCode ?? null,
  };
}

export async function requestRefundAction(params: {
  orderId: string;
  reason: string;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireUser();
  const payStore = getPaymentsHarnessStore();
  const order = payStore.orders.find((o) => o.id === params.orderId);
  const isFinanceOrDirector = actor.roles.includes('finance') || actor.roles.includes('director') || actor.roles.includes('super_admin');
  if (!order || (order.buyerProfileId !== actor.id && !isFinanceOrDirector)) {
    return { ok: false, message: 'Forbidden or order not found.' };
  }

  const res = requestRefundMaker({
    orderId: params.orderId,
    actorId: actor.id,
    reason: params.reason,
  });
  if (!res.ok) {
    return { ok: false, message: res.errorMessage ?? 'Unable to request refund.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/finance');
  return {
    ok: true,
    message: 'Refund request submitted (Maker step). Awaiting second Finance/Director checker approval.',
  };
}

export async function decideRefundAction(params: {
  refundId: string;
  decision: 'approved' | 'rejected';
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireRole(['super_admin', 'director', 'finance'], { requireMfa: true });
  const res = await approveOrRejectRefundChecker({
    refundId: params.refundId,
    checkerId: actor.id,
    decision: params.decision,
  });

  if (!res.ok) {
    return { ok: false, message: res.errorMessage ?? 'Refund decision rejected.' };
  }

  revalidatePath('/admin/finance');
  revalidatePath('/dashboard');
  return {
    ok: true,
    message:
      params.decision === 'approved'
        ? 'Refund checker approval completed, ticket QR revoked, and provider refund triggered.'
        : 'Refund request rejected.',
  };
}

export async function requestUpgradeAction(params: {
  ticketId: string;
  targetPassTypeId: PassId;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireUser();
  const res = await upgradeUserPassTicket({
    ticketId: params.ticketId,
    actorId: actor.id,
    targetPassTypeId: params.targetPassTypeId,
  });

  if (!res.ok) {
    return { ok: false, message: res.errorMessage ?? 'Upgrade failed.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/finance');
  return {
    ok: true,
    message: `Pass upgraded cleanly. Previous QR revoked; new ticket ${res.newTicketCode} issued.`,
  };
}

export async function requestTransferAction(params: {
  ticketId: string;
  toEmail: string;
  toName: string;
  reason: string;
}): Promise<{ ok: boolean; message: string }> {
  const actor = await requireUser();
  const cleanEmail = params.toEmail.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, message: 'Enter a valid recipient email address.' };
  }

  // Deterministic recipient profile ID lookup (or derived sandbox UUID for E2E)
  let toProfileId = `tr_${Buffer.from(cleanEmail).toString('hex').slice(0, 24)}`;
  try {
    const admin = createSupabaseAdminClient();
    const { data } = await admin
      .from('profiles')
      .select('id')
      .eq('email', cleanEmail)
      .maybeSingle();
    if (data?.id) toProfileId = data.id;
  } catch {
    // Fallback ID in E2E harness
  }

  const res = await transferUserPassTicket({
    ticketId: params.ticketId,
    fromProfileId: actor.id,
    toProfileId,
    toEmail: cleanEmail,
    toName: params.toName.trim() || cleanEmail,
    reason: params.reason,
  });

  if (!res.ok) {
    return { ok: false, message: res.errorMessage ?? 'Transfer failed.' };
  }

  revalidatePath('/dashboard');
  revalidatePath('/admin/finance');
  return {
    ok: true,
    message: `Pass transferred to ${cleanEmail}. Sender QR permanently revoked; new ticket ${res.newTicketCode} issued.`,
  };
}

export async function runFinanceReconciliationAction(): Promise<{
  ok: boolean;
  report?: FinanceReconciliationReport;
  message: string;
}> {
  await requireRole(['super_admin', 'director', 'finance'], { requireMfa: true });
  const report = await runPaymentReconciliation();
  revalidatePath('/admin/finance');
  return {
    ok: true,
    report,
    message: `Reconciliation complete: ${report.capturedCount} captured orders, ${report.anomalies.length} anomaly(s).`,
  };
}

export async function exportFinanceLedgerCsvAction(): Promise<{ ok: boolean; csv: string }> {
  const actor = await requireRole(['super_admin', 'director', 'finance'], { requireMfa: true });
  const payStore = getPaymentsHarnessStore();

  const header = ['entry_id', 'created_at', 'entry_type', 'direction', 'amount_paise', 'currency', 'reference_table', 'reference_id', 'description'].join(',');
  const lines = payStore.ledgerEntries.map((e) =>
    [
      e.id,
      e.createdAt,
      e.entryType,
      e.direction,
      String(e.amountPaise),
      e.currency,
      e.referenceTable,
      e.referenceId,
      JSON.stringify(e.description),
    ].join(','),
  );

  try {
    const admin = createSupabaseAdminClient();
    await admin.from('audit_log').insert({
      actor_id: actor.id,
      action: 'INSERT',
      table_name: 'ledger_entries',
      record_id: null,
      after_data: {
        event: 'finance_ledger_csv_export',
        rowCount: payStore.ledgerEntries.length,
      },
    });
  } catch {
    logServerEvent('info', 'finance_ledger_csv_export', crypto.randomUUID(), {
      actorId: actor.id,
      rowCount: payStore.ledgerEntries.length,
    });
  }

  return { ok: true, csv: [header, ...lines].join('\n') };
}
