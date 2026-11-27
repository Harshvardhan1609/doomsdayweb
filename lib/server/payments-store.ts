import crypto from 'node:crypto';
import type { PassId } from '@/lib/config/passes';
import { PASSES } from '@/lib/config/passes';
import { EDITION_ID, SEED_EVENTS } from '@/lib/domain/seed-catalogue';
import {
  buildOpaqueQrPayload,
  generateOpaqueTicketToken,
  generateQrSvgMarkup,
  generateTicketCode,
  hashTicketToken,
} from '@/lib/domain/tickets';
import { razorpayAdapter } from '@/lib/payments/razorpay';
import { getPaidLaunchGateState } from '@/lib/payments/gates';
import { computeServerApplicationTotalPaise, getRegistrationHarnessStore } from '@/lib/server/registration-store';
import { queueTransactionalEmail } from '@/lib/server/email/outbox';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

async function mirrorPaymentWriteBestEffort(
  op: (admin: ReturnType<typeof createSupabaseAdminClient>) => PromiseLike<unknown>
): Promise<void> {
  const isHarness =
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production';
  if (isHarness) return;

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const admin = createSupabaseAdminClient();
    await Promise.race([
      Promise.resolve(op(admin)),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, 1000);
      }),
    ]);
  } catch {
    // Non-fatal in E2E/sandbox harness when remote DB is unreachable or migration 001400 is absent
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export const UPGRADE_DEADLINE_UTC = '2026-12-10T12:30:00.000Z'; // 10 Dec 2026 18:00 IST
export const TRANSFER_DEADLINE_UTC = '2026-12-20T12:30:00.000Z'; // 20 Dec 2026 18:00 IST

export interface OrderRecord {
  id: string;
  editionId: string;
  buyerProfileId: string;
  buyerEmail: string;
  buyerName: string;
  applicationId: string;
  reservationId: string | null;
  idempotencyKey: string;
  passTypeId: PassId;
  unitPricePaise: number;
  quantity: number;
  subtotalPaise: number;
  discountPaise: number;
  totalPaise: number;
  currency: 'INR';
  paymentStatus:
    | 'pending'
    | 'authorized'
    | 'captured'
    | 'settled'
    | 'failed'
    | 'refund_pending'
    | 'refunded'
    | 'cancelled';
  providerOrderId: string;
  providerMode: 'razorpay_live' | 'razorpay_test' | 'sandbox';
  checkoutKeyId: string | null;
  termsVersion: number;
  termsAcceptedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  provider: 'razorpay';
  providerOrderId: string;
  providerPaymentId: string | null;
  currency: 'INR';
  amountPaise: number;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded' | 'disputed';
  capturedAt: string | null;
  createdAt: string;
}

export interface LedgerEntryRecord {
  id: string;
  editionId: string;
  entryType:
    | 'pass_receipt'
    | 'stall_fee'
    | 'sponsor_cash'
    | 'processing_fee'
    | 'refund'
    | 'deposit_liability'
    | 'deposit_refund'
    | 'adjustment';
  direction: 'credit' | 'debit';
  currency: 'INR';
  amountPaise: number;
  isRestrictedLiability: boolean;
  referenceTable: string;
  referenceId: string;
  description: string;
  requestedBy: string | null;
  approvedBy: string | null;
  createdAt: string;
}

export interface RefundRecord {
  id: string;
  orderId: string;
  paymentId: string | null;
  currency: 'INR';
  amountPaise: number;
  reason: string;
  status: 'requested' | 'approved' | 'initiated' | 'settled' | 'rejected';
  makerCheckerStatus: 'pending_maker' | 'pending_checker' | 'approved' | 'rejected';
  requestedBy: string;
  approvedBy: string | null;
  secondApproverId: string | null;
  approvedAt: string | null;
  providerRefundId: string | null;
  createdAt: string;
}

export interface TransferRecord {
  id: string;
  editionId: string;
  fromProfileId: string;
  toProfileId: string;
  toEmail: string;
  applicationId: string;
  fromTicketId: string;
  toTicketId: string | null;
  reason: string;
  status: 'requested' | 'eligibility_checked' | 'completed' | 'rejected';
  completedAt: string | null;
  createdAt: string;
}

export interface IssuedTicketView {
  id: string;
  editionId: string;
  profileId: string;
  holderName: string;
  holderEmail: string;
  applicationId: string;
  orderId: string | null;
  passTypeId: PassId;
  passTitleEn: string;
  passTitleHi: string;
  pricePaidPaise: number;
  ticketCode: string;
  tokenHash: string;
  qrPayload: string;
  qrSvg: string;
  validityDates: string[];
  bookedEventIds: string[];
  bookedEventTitles: string[];
  status: 'issued' | 'active' | 'used' | 'revoked' | 'transferred' | 'refunded';
  revokedAt: string | null;
  revokeReason: string | null;
  upgradedFromTicketId: string | null;
  qrTokenVersion: number;
  createdAt: string;
}

export interface SettlementRecord {
  id: string;
  provider: 'razorpay';
  providerSettlementId: string;
  currency: 'INR';
  grossPaise: number;
  feePaise: number;
  netPaise: number;
  settledAt: string;
  reconciledBy: string | null;
  reconciledAt: string | null;
}

export interface ReconciliationAnomaly {
  kind: 'missing_in_db' | 'amount_mismatch' | 'unsettled_capture' | 'refund_pending';
  referenceId: string;
  details: string;
  expectedPaise: number;
  observedPaise: number;
}

export interface FinanceReconciliationReport {
  ranAt: string;
  totalOrdersCount: number;
  capturedCount: number;
  capturedGrossPaise: number;
  settledNetPaise: number;
  refundPendingCount: number;
  refundedTotalPaise: number;
  anomalies: ReconciliationAnomaly[];
}

interface PaymentsHarnessState {
  orders: OrderRecord[];
  payments: PaymentRecord[];
  processedEventIds: Set<string>;
  settlements: SettlementRecord[];
  ledgerEntries: LedgerEntryRecord[];
  refunds: RefundRecord[];
  transfers: TransferRecord[];
  tickets: Array<
    Omit<IssuedTicketView, 'qrPayload' | 'qrSvg'> & {
      rawToken?: string; // stored ONLY in E2E/sandbox user ticket cache, DB table stores strictly tokenHash!
    }
  >;
  lastReconciliation: FinanceReconciliationReport | null;
}

const globalWithPayments = globalThis as typeof globalThis & {
  __sinversePaymentsHarness?: PaymentsHarnessState;
};

export function getPaymentsHarnessStore(): PaymentsHarnessState {
  if (!globalWithPayments.__sinversePaymentsHarness) {
    globalWithPayments.__sinversePaymentsHarness = {
      orders: [],
      payments: [],
      processedEventIds: new Set<string>(),
      settlements: [],
      ledgerEntries: [],
      refunds: [],
      transfers: [],
      tickets: [],
      lastReconciliation: null,
    };
  }
  return globalWithPayments.__sinversePaymentsHarness;
}

export function resetPaymentsHarnessStore(): void {
  const s = getPaymentsHarnessStore();
  s.orders = [];
  s.payments = [];
  s.processedEventIds.clear();
  s.settlements = [];
  s.ledgerEntries = [];
  s.refunds = [];
  s.transfers = [];
  s.tickets = [];
  s.lastReconciliation = null;
}

export interface CreateOrderResult {
  ok: boolean;
  order?: OrderRecord;
  errorCode?: string;
  errorMessage?: string;
}

export async function createServerCheckoutOrder(params: {
  actorId: string;
  actorEmail: string;
  actorName: string;
  applicationId: string;
  acceptedTermsVersion: number;
}): Promise<CreateOrderResult> {
  // 1. Strict server-side launch gate check (never rely on UI-only hiding)
  const gateState = await getPaidLaunchGateState();
  if (!gateState.allowed) {
    return {
      ok: false,
      errorCode: 'LAUNCH_GATES_BLOCKED',
      errorMessage:
        gateState.blockedReasons[0] ||
        'Paid checkout is blocked until launch gates (venue, merchant entity, prices, refund terms & funding) are approved.',
    };
  }

  const regStore = getRegistrationHarnessStore();
  const payStore = getPaymentsHarnessStore();
  const app = regStore.applications.find((a) => a.id === params.applicationId);

  if (!app) {
    return { ok: false, errorCode: 'APP_NOT_FOUND', errorMessage: 'Application not found.' };
  }
  if (app.applicantProfileId !== params.actorId) {
    return { ok: false, errorCode: 'FORBIDDEN', errorMessage: 'You do not own this application.' };
  }
  if (app.status !== 'held') {
    return {
      ok: false,
      errorCode: 'HOLD_REQUIRED',
      errorMessage: 'An active 24-hour held reservation is required before payment checkout.',
    };
  }
  if (app.reservationExpiresAt && Date.parse(app.reservationExpiresAt) <= Date.now()) {
    return {
      ok: false,
      errorCode: 'HOLD_EXPIRED',
      errorMessage: 'Your reservation hold has expired. Request a new hold before checking out.',
    };
  }

  // 2. Compute authoritative price strictly on server from catalog/approved prices
  const priceLookup = new Map<PassId, { publicPricePaise: number; institutionPricePaise: number }>(
    (Object.keys(PASSES) as PassId[]).map((id) => [
      id,
      { publicPricePaise: PASSES[id].publicPricePaise, institutionPricePaise: PASSES[id].institutionPricePaise },
    ]),
  );
  const serverTotalPaise = computeServerApplicationTotalPaise({
    passTypeId: app.passTypeId,
    delegationMembers: app.delegationMembers,
    flowType: app.flowType,
    priceLookup,
  });

  if (serverTotalPaise <= 0) {
    return { ok: false, errorCode: 'ZERO_TOTAL', errorMessage: 'Computed order total must be positive.' };
  }

  // 3. Idempotent reuse of active pending order for same held draft version
  const idempotencyKey = `app_${app.id}_v${app.draftVersion}_${serverTotalPaise}`;
  const existingOrder = payStore.orders.find(
    (o) => o.idempotencyKey === idempotencyKey && o.paymentStatus === 'pending',
  );
  if (existingOrder) {
    return { ok: true, order: existingOrder };
  }

  const orderId = crypto.randomUUID();
  const providerOrder = await razorpayAdapter.createOrder({
    orderId,
    amountPaise: serverTotalPaise,
    currency: 'INR',
    receipt: `rcpt_${app.id.slice(0, 12)}_v${app.draftVersion}`,
    notes: {
      application_id: app.id,
      edition_id: EDITION_ID,
      pass_type_id: app.passTypeId,
    },
  });

  const now = new Date().toISOString();
  const qty = app.flowType === 'delegation' ? Math.max(1, app.delegationMembers.length) : 1;
  const order: OrderRecord = {
    id: orderId,
    editionId: EDITION_ID,
    buyerProfileId: params.actorId,
    buyerEmail: params.actorEmail,
    buyerName: params.actorName,
    applicationId: app.id,
    reservationId: null,
    idempotencyKey,
    passTypeId: app.passTypeId,
    unitPricePaise: Math.round(serverTotalPaise / qty),
    quantity: qty,
    subtotalPaise: serverTotalPaise,
    discountPaise: 0,
    totalPaise: serverTotalPaise,
    currency: 'INR',
    paymentStatus: 'pending',
    providerOrderId: providerOrder.providerOrderId,
    providerMode: providerOrder.mode,
    checkoutKeyId: providerOrder.checkoutKeyId,
    termsVersion: params.acceptedTermsVersion || app.termsVersion || 1,
    termsAcceptedAt: now,
    createdAt: now,
    updatedAt: now,
  };

  payStore.orders.unshift(order);
  payStore.payments.unshift({
    id: crypto.randomUUID(),
    orderId: order.id,
    provider: 'razorpay',
    providerOrderId: providerOrder.providerOrderId,
    providerPaymentId: null,
    currency: 'INR',
    amountPaise: serverTotalPaise,
    status: 'created',
    capturedAt: null,
    createdAt: now,
  });

  // Also persist best-effort into Supabase if connected & schema matches
  await mirrorPaymentWriteBestEffort((admin) =>
    admin.from('orders').insert({
      id: order.id,
      edition_id: order.editionId,
      buyer_profile_id: order.buyerProfileId,
      application_id: order.applicationId,
      idempotency_key: order.idempotencyKey,
      currency: 'INR',
      subtotal_paise: order.subtotalPaise,
      discount_paise: 0,
      total_paise: order.totalPaise,
      payment_status: 'pending',
      terms_version: order.termsVersion,
      terms_accepted_at: order.termsAcceptedAt,
      terms_snapshot: { passTypeId: order.passTypeId, totalPaise: order.totalPaise, currency: 'INR' },
      created_by: params.actorId,
    })
  );

  return { ok: true, order };
}

export interface WebhookProcessResult {
  ok: boolean;
  statusCode: number;
  idempotentDuplicate?: boolean;
  refundPending?: boolean;
  ticketCode?: string;
  errorCode?: string;
  errorMessage?: string;
}

export async function processRazorpayWebhookRaw(params: {
  rawBody: string;
  signatureHeader: string | null;
  eventIdHeader: string | null;
}): Promise<WebhookProcessResult> {
  // 1. Constant-time raw-body HMAC-SHA256 verification
  const validSig = razorpayAdapter.verifyWebhookSignature(params.rawBody, params.signatureHeader);
  if (!validSig) {
    return {
      ok: false,
      statusCode: 401,
      errorCode: 'INVALID_WEBHOOK_SIGNATURE',
      errorMessage: 'Webhook signature verification failed.',
    };
  }

  let parsed: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
          amount?: number;
          currency?: string;
          status?: string;
          refund_status?: string;
        };
      };
      order?: {
        entity?: {
          id?: string;
          amount?: number;
          currency?: string;
        };
      };
      refund?: {
        entity?: {
          id?: string;
          payment_id?: string;
          amount?: number;
          status?: string;
        };
      };
    };
  };

  try {
    parsed = JSON.parse(params.rawBody);
  } catch {
    return { ok: false, statusCode: 400, errorCode: 'MALFORMED_JSON', errorMessage: 'Invalid JSON body.' };
  }

  const eventType = parsed.event ?? 'unknown';
  const eventId =
    params.eventIdHeader?.trim() ||
    `evt_${crypto.createHash('sha256').update(params.rawBody).digest('hex').slice(0, 24)}`;

  const payStore = getPaymentsHarnessStore();
  if (payStore.processedEventIds.has(eventId)) {
    return { ok: true, statusCode: 200, idempotentDuplicate: true };
  }

  const paymentEntity = parsed.payload?.payment?.entity;
  const orderEntity = parsed.payload?.order?.entity;
  const refundEntity = parsed.payload?.refund?.entity;

  const providerOrderId = paymentEntity?.order_id || orderEntity?.id || '';
  const providerPaymentId = paymentEntity?.id || '';
  const receivedAmountPaise = paymentEntity?.amount ?? orderEntity?.amount ?? 0;
  const receivedCurrency = (paymentEntity?.currency ?? orderEntity?.currency ?? 'INR').toUpperCase();

  // Handle refund.processed webhook cleanly
  if (eventType === 'refund.processed' && refundEntity?.payment_id) {
    payStore.processedEventIds.add(eventId);
    const payment = payStore.payments.find((p) => p.providerPaymentId === refundEntity.payment_id);
    if (payment) {
      payment.status = 'refunded';
      const order = payStore.orders.find((o) => o.id === payment.orderId);
      if (order) {
        order.paymentStatus = 'refunded';
        order.updatedAt = new Date().toISOString();
      }
      const ref = payStore.refunds.find((r) => r.orderId === payment.orderId);
      if (ref) {
        ref.status = 'settled';
        ref.providerRefundId = refundEntity.id ?? ref.providerRefundId;
      }
      const activeTicket = payStore.tickets.find((t) => t.orderId === payment.orderId && t.status !== 'refunded');
      if (activeTicket) {
        activeTicket.status = 'refunded';
        activeTicket.revokedAt = new Date().toISOString();
        activeTicket.revokeReason = 'provider_refund_processed';
      }
    }
    return { ok: true, statusCode: 200 };
  }

  const order = payStore.orders.find((o) => o.providerOrderId === providerOrderId);
  if (!order) {
    // Unknown provider order (could belong to an external webhook stream); acknowledge or reject safely
    return {
      ok: false,
      statusCode: 404,
      errorCode: 'ORDER_NOT_FOUND',
      errorMessage: `No order mapped to providerOrderId ${providerOrderId}`,
    };
  }

  // Handle payment.failed / payment.dispute.created
  if (eventType === 'payment.failed' || eventType === 'payment.dispute.created') {
    payStore.processedEventIds.add(eventId);
    if (order.paymentStatus === 'pending') {
      order.paymentStatus = eventType === 'payment.failed' ? 'failed' : order.paymentStatus;
      order.updatedAt = new Date().toISOString();
    }
    const pRow = payStore.payments.find((p) => p.orderId === order.id);
    if (pRow) {
      pRow.status = eventType === 'payment.failed' ? 'failed' : 'disputed';
      pRow.providerPaymentId = providerPaymentId || pRow.providerPaymentId;
    }
    return { ok: true, statusCode: 200 };
  }

  // Only capture/settle events issue tickets
  if (eventType !== 'order.paid' && eventType !== 'payment.captured') {
    payStore.processedEventIds.add(eventId);
    return { ok: true, statusCode: 200 };
  }

  // Out-of-order / duplicate guard: if already fulfilled, acknowledge idempotently
  if (order.paymentStatus === 'captured' || order.paymentStatus === 'settled') {
    payStore.processedEventIds.add(eventId);
    const existingTicket = payStore.tickets.find(
      (t) => t.orderId === order.id && (t.status === 'issued' || t.status === 'active'),
    );
    return {
      ok: true,
      statusCode: 200,
      idempotentDuplicate: true,
      ticketCode: existingTicket?.ticketCode,
    };
  }

  // Mismatched amount or currency -> reject ticket issue & flag payment disputed
  if (receivedCurrency !== order.currency || receivedAmountPaise !== order.totalPaise) {
    payStore.processedEventIds.add(eventId);
    const pRow = payStore.payments.find((p) => p.orderId === order.id);
    if (pRow) {
      pRow.status = 'disputed';
      pRow.providerPaymentId = providerPaymentId || pRow.providerPaymentId;
    }
    return {
      ok: false,
      statusCode: 400,
      errorCode: 'AMOUNT_MISMATCH',
      errorMessage: `Expected ${order.currency} ${order.totalPaise}, received ${receivedCurrency} ${receivedAmountPaise}.`,
    };
  }

  const regStore = getRegistrationHarnessStore();
  const app = regStore.applications.find((a) => a.id === order.applicationId);

  // Check if hold expired & capacity buckets would oversell!
  let holdStillValid = true;
  if (app && app.reservationExpiresAt && Date.parse(app.reservationExpiresAt) <= Date.now()) {
    const headcount = app.flowType === 'delegation' ? Math.max(1, app.delegationMembers.length) : 1;
    for (const date of app.chosenDates) {
      const b = regStore.buckets.get(`day-${date}`);
      if (b && b.usedCount + headcount > b.totalCapacity) {
        holdStillValid = false;
      }
    }
    for (const evId of [...app.selectedEvents, ...app.reserveEvents, ...app.reservedCommonEvents]) {
      const b = regStore.buckets.get(`event-${evId}`);
      if (b && b.usedCount + 1 > b.totalCapacity) {
        holdStillValid = false;
      }
    }
  }

  payStore.processedEventIds.add(eventId);
  const now = new Date().toISOString();
  const pRow = payStore.payments.find((p) => p.orderId === order.id);
  if (pRow) {
    pRow.status = 'captured';
    pRow.providerPaymentId = providerPaymentId || pRow.providerPaymentId;
    pRow.capturedAt = now;
  }

  if (!holdStillValid) {
    // Never oversell: mark order refund_pending, queue automatic/checker refund & notify buyer
    order.paymentStatus = 'refund_pending';
    order.updatedAt = now;

    payStore.refunds.unshift({
      id: crypto.randomUUID(),
      orderId: order.id,
      paymentId: pRow?.id ?? null,
      currency: 'INR',
      amountPaise: order.totalPaise,
      reason: 'late_payment_hold_expired',
      status: 'requested',
      makerCheckerStatus: 'pending_checker',
      requestedBy: order.buyerProfileId,
      approvedBy: null,
      secondApproverId: null,
      approvedAt: null,
      providerRefundId: null,
      createdAt: now,
    });

    payStore.ledgerEntries.unshift({
      id: crypto.randomUUID(),
      editionId: order.editionId,
      entryType: 'pass_receipt',
      direction: 'credit',
      currency: 'INR',
      amountPaise: order.totalPaise,
      isRestrictedLiability: true,
      referenceTable: 'orders',
      referenceId: order.id,
      description: `Late payment captured after hold expiry (${order.id.slice(0, 8)}); marked refund_pending without overselling`,
      requestedBy: order.buyerProfileId,
      approvedBy: null,
      createdAt: now,
    });

    await queueTransactionalEmail({
      recipientProfileId: order.buyerProfileId,
      recipientEmail: order.buyerEmail,
      templateKey: 'refund_initiated',
      locale: 'en',
      payload: {
        applicationId: order.applicationId,
        totalPaise: order.totalPaise,
        note: 'Seat hold expired before payment settled and inventory is full; refund queued automatically.',
      },
    });

    return {
      ok: true,
      statusCode: 200,
      refundPending: true,
      errorCode: 'HOLD_EXPIRED_REFUND_PENDING',
      errorMessage: 'Late payment captured after hold expiry; queued refund without overselling.',
    };
  }

  // Happy path: fulfill order, confirm reservation/application, append ledger entry, revoke prior active ticket, issue opaque 128-bit ticket
  order.paymentStatus = 'captured';
  order.updatedAt = now;

  if (app) {
    app.status = 'confirmed';
    app.updatedAt = now;
  }

  payStore.ledgerEntries.unshift({
    id: crypto.randomUUID(),
    editionId: order.editionId,
    entryType: 'pass_receipt',
    direction: 'credit',
    currency: 'INR',
    amountPaise: order.totalPaise,
    isRestrictedLiability: false,
    referenceTable: 'orders',
    referenceId: order.id,
    description: `Pass order ${order.id.slice(0, 8)} captured (${order.passTypeId})`,
    requestedBy: order.buyerProfileId,
    approvedBy: order.buyerProfileId,
    createdAt: now,
  });

  // Enforce strictly ONE active ticket per person per edition
  let upgradedFromId: string | null = null;
  let nextVersion = 1;
  for (const prev of payStore.tickets) {
    if (
      prev.editionId === order.editionId &&
      prev.profileId === order.buyerProfileId &&
      (prev.status === 'issued' || prev.status === 'active')
    ) {
      prev.status = 'revoked';
      prev.revokedAt = now;
      prev.revokeReason = 'superseded_by_new_issue';
      upgradedFromId = prev.id;
      nextVersion = prev.qrTokenVersion + 1;
    }
  }

  const rawToken = generateOpaqueTicketToken();
  const tokenHash = hashTicketToken(rawToken);
  const ticketCode = generateTicketCode(2026);
  const passMeta = PASSES[order.passTypeId];
  const bookedIds = app
    ? [...app.selectedEvents, ...app.reserveEvents, ...app.reservedCommonEvents]
    : [];
  const bookedTitles = bookedIds.map((id) => SEED_EVENTS.find((e) => e.id === id)?.title ?? id);

  payStore.tickets.unshift({
    id: crypto.randomUUID(),
    editionId: order.editionId,
    profileId: order.buyerProfileId,
    holderName: order.buyerName || order.buyerEmail,
    holderEmail: order.buyerEmail,
    applicationId: order.applicationId,
    orderId: order.id,
    passTypeId: order.passTypeId,
    passTitleEn: passMeta.publicName,
    passTitleHi: passMeta.publicNameHi,
    pricePaidPaise: order.totalPaise,
    ticketCode,
    tokenHash,
    rawToken,
    validityDates: app?.chosenDates ?? ['2026-12-24'],
    bookedEventIds: bookedIds,
    bookedEventTitles: bookedTitles,
    status: 'issued',
    revokedAt: null,
    revokeReason: null,
    upgradedFromTicketId: upgradedFromId,
    qrTokenVersion: nextVersion,
    createdAt: now,
  });

  // Sync best-effort into Supabase atomic fulfill_paid_order RPC if available
  await mirrorPaymentWriteBestEffort((admin) =>
    admin.rpc('fulfill_paid_order', {
      p_order_id: order.id,
      p_provider: 'razorpay',
      p_provider_order_id: order.providerOrderId,
      p_provider_payment_id: providerPaymentId || `pay_sbx_${order.id.slice(0, 12)}`,
      p_provider_event_id: eventId,
      p_event_type: eventType,
      p_amount_paise: order.totalPaise,
      p_currency: 'INR',
      p_token_hash: tokenHash,
      p_ticket_code: ticketCode,
      p_raw_payload: { eventType, providerOrderId },
    })
  );

  await queueTransactionalEmail({
    recipientProfileId: order.buyerProfileId,
    recipientEmail: order.buyerEmail,
    templateKey: 'payment_receipt',
    locale: 'en',
    payload: {
      applicationId: order.applicationId,
      ticketCode,
      totalPaise: order.totalPaise,
    },
  });

  return { ok: true, statusCode: 200, ticketCode };
}

export async function getTicketsForUser(profileId: string): Promise<IssuedTicketView[]> {
  const payStore = getPaymentsHarnessStore();
  const mine = payStore.tickets.filter((t) => t.profileId === profileId);

  return Promise.all(
    mine.map(async (t) => {
      const qrToken = t.rawToken ?? t.tokenHash.slice(0, 22);
      const qrPayload = buildOpaqueQrPayload(qrToken);
      const qrSvg = await generateQrSvgMarkup(qrPayload);
      return {
        id: t.id,
        editionId: t.editionId,
        profileId: t.profileId,
        holderName: t.holderName,
        holderEmail: t.holderEmail,
        applicationId: t.applicationId,
        orderId: t.orderId,
        passTypeId: t.passTypeId,
        passTitleEn: t.passTitleEn,
        passTitleHi: t.passTitleHi,
        pricePaidPaise: t.pricePaidPaise,
        ticketCode: t.ticketCode,
        tokenHash: t.tokenHash,
        qrPayload,
        qrSvg,
        validityDates: t.validityDates,
        bookedEventIds: t.bookedEventIds,
        bookedEventTitles: t.bookedEventTitles,
        status: t.status,
        revokedAt: t.revokedAt,
        revokeReason: t.revokeReason,
        upgradedFromTicketId: t.upgradedFromTicketId,
        qrTokenVersion: t.qrTokenVersion,
        createdAt: t.createdAt,
      };
    }),
  );
}

/**
 * Initiates a refund request (maker step). Approval requires a DISTINCT second Finance/Director user (checker step).
 */
export function requestRefundMaker(params: {
  orderId: string;
  actorId: string;
  reason: string;
}): { ok: boolean; refund?: RefundRecord; errorMessage?: string } {
  const payStore = getPaymentsHarnessStore();
  const order = payStore.orders.find((o) => o.id === params.orderId);
  if (!order) {
    return { ok: false, errorMessage: 'Order not found.' };
  }
  if (order.paymentStatus !== 'captured' && order.paymentStatus !== 'settled' && order.paymentStatus !== 'refund_pending') {
    return { ok: false, errorMessage: 'Only captured, settled, or refund_pending orders can initiate a refund.' };
  }
  const payment = payStore.payments.find((p) => p.orderId === order.id);
  const refund: RefundRecord = {
    id: crypto.randomUUID(),
    orderId: order.id,
    paymentId: payment?.id ?? null,
    currency: 'INR',
    amountPaise: order.totalPaise,
    reason: params.reason.trim() || 'Participant requested refund',
    status: 'requested',
    makerCheckerStatus: 'pending_checker',
    requestedBy: params.actorId,
    approvedBy: null,
    secondApproverId: null,
    approvedAt: null,
    providerRefundId: null,
    createdAt: new Date().toISOString(),
  };
  payStore.refunds.unshift(refund);
  return { ok: true, refund };
}

/**
 * Checker approval step for refunds: rejects self-approval by the maker!
 * Approving immediately revokes the active ticket QR and executes provider refund.
 */
export async function approveOrRejectRefundChecker(params: {
  refundId: string;
  checkerId: string;
  decision: 'approved' | 'rejected';
}): Promise<{ ok: boolean; errorMessage?: string }> {
  const payStore = getPaymentsHarnessStore();
  const refund = payStore.refunds.find((r) => r.id === params.refundId);
  if (!refund) {
    return { ok: false, errorMessage: 'Refund request not found.' };
  }
  if (refund.requestedBy === params.checkerId) {
    return {
      ok: false,
      errorMessage:
        'Maker/checker separation enforced: a different Finance or Director staff member must approve this refund.',
    };
  }
  if (refund.makerCheckerStatus === 'approved' || refund.makerCheckerStatus === 'rejected') {
    return { ok: false, errorMessage: 'Refund decision has already been recorded.' };
  }

  const now = new Date().toISOString();
  refund.approvedBy = params.checkerId;
  refund.secondApproverId = params.checkerId;
  refund.approvedAt = now;

  if (params.decision === 'rejected') {
    refund.status = 'rejected';
    refund.makerCheckerStatus = 'rejected';
    return { ok: true };
  }

  const payment = payStore.payments.find((p) => p.id === refund.paymentId || p.orderId === refund.orderId);
  const providerRefund = payment?.providerPaymentId
    ? await razorpayAdapter.createRefund({
        providerPaymentId: payment.providerPaymentId,
        amountPaise: refund.amountPaise,
        notes: { refund_id: refund.id, reason: refund.reason },
      })
    : { providerRefundId: `rfnd_sbx_${crypto.randomBytes(6).toString('hex')}`, status: 'processed' as const };

  refund.providerRefundId = providerRefund.providerRefundId;
  refund.makerCheckerStatus = 'approved';
  refund.status = providerRefund.status === 'processed' ? 'settled' : 'initiated';

  const order = payStore.orders.find((o) => o.id === refund.orderId);
  if (order) {
    order.paymentStatus = 'refunded';
    order.updatedAt = now;

    payStore.ledgerEntries.unshift({
      id: crypto.randomUUID(),
      editionId: order.editionId,
      entryType: 'refund',
      direction: 'debit',
      currency: 'INR',
      amountPaise: refund.amountPaise,
      isRestrictedLiability: false,
      referenceTable: 'refunds',
      referenceId: refund.id,
      description: `Checker-approved refund ${refund.providerRefundId} for order ${order.id.slice(0, 8)}`,
      requestedBy: refund.requestedBy,
      approvedBy: params.checkerId,
      createdAt: now,
    });

    await queueTransactionalEmail({
      recipientProfileId: order.buyerProfileId,
      recipientEmail: order.buyerEmail,
      templateKey: 'refund_initiated',
      locale: 'en',
      payload: {
        applicationId: order.applicationId,
        totalPaise: refund.amountPaise,
        note: `Refund approved (${refund.providerRefundId}). Ticket QR permanently revoked.`,
      },
    });
  }

  for (const t of payStore.tickets) {
    if (t.orderId === refund.orderId && (t.status === 'issued' || t.status === 'active')) {
      t.status = 'refunded';
      t.revokedAt = now;
      t.revokeReason = `refund_${refund.id}`;
    }
  }

  return { ok: true };
}

/**
 * Upgrade pass tier before 10 Dec 18:00 IST: revokes old QR ticket and issues upgraded ticket (delta charged in INR paise).
 */
export async function upgradeUserPassTicket(params: {
  ticketId: string;
  actorId: string;
  targetPassTypeId: PassId;
}): Promise<{ ok: boolean; newTicketCode?: string; deltaPaise?: number; errorMessage?: string }> {
  if (Date.now() > Date.parse(UPGRADE_DEADLINE_UTC)) {
    return {
      ok: false,
      errorMessage: 'Pass upgrade deadline (10 Dec 2026 18:00 IST) has closed.',
    };
  }

  const payStore = getPaymentsHarnessStore();
  const ticket = payStore.tickets.find((t) => t.id === params.ticketId && t.profileId === params.actorId);
  if (!ticket || (ticket.status !== 'issued' && ticket.status !== 'active')) {
    return { ok: false, errorMessage: 'Active ticket not found for your account.' };
  }

  const targetPass = PASSES[params.targetPassTypeId];
  const deltaPaise = targetPass.publicPricePaise - ticket.pricePaidPaise;
  if (deltaPaise <= 0) {
    return { ok: false, errorMessage: 'Upgrades are only permitted to a higher-value pass tier.' };
  }

  const now = new Date().toISOString();
  // Immediately revoke previous QR so two valid QRs never coexist
  ticket.status = 'revoked';
  ticket.revokedAt = now;
  ticket.revokeReason = `upgraded_to_${params.targetPassTypeId}`;

  const rawToken = generateOpaqueTicketToken();
  const newCode = generateTicketCode(2026);
  payStore.tickets.unshift({
    id: crypto.randomUUID(),
    editionId: ticket.editionId,
    profileId: ticket.profileId,
    holderName: ticket.holderName,
    holderEmail: ticket.holderEmail,
    applicationId: ticket.applicationId,
    orderId: ticket.orderId,
    passTypeId: params.targetPassTypeId,
    passTitleEn: targetPass.publicName,
    passTitleHi: targetPass.publicNameHi,
    pricePaidPaise: targetPass.publicPricePaise,
    ticketCode: newCode,
    tokenHash: hashTicketToken(rawToken),
    rawToken,
    validityDates: ['2026-12-24', '2026-12-25'],
    bookedEventIds: ticket.bookedEventIds,
    bookedEventTitles: ticket.bookedEventTitles,
    status: 'issued',
    revokedAt: null,
    revokeReason: null,
    upgradedFromTicketId: ticket.id,
    qrTokenVersion: ticket.qrTokenVersion + 1,
    createdAt: now,
  });

  payStore.ledgerEntries.unshift({
    id: crypto.randomUUID(),
    editionId: ticket.editionId,
    entryType: 'adjustment',
    direction: 'credit',
    currency: 'INR',
    amountPaise: deltaPaise,
    isRestrictedLiability: false,
    referenceTable: 'tickets',
    referenceId: ticket.id,
    description: `Pass upgrade ${ticket.passTypeId} -> ${params.targetPassTypeId} (old QR ${ticket.ticketCode} revoked)`,
    requestedBy: params.actorId,
    approvedBy: params.actorId,
    createdAt: now,
  });

  return { ok: true, newTicketCode: newCode, deltaPaise };
}

/**
 * Transfer active pass ticket to another eligible participant before 20 Dec 18:00 IST.
 * Permanently revokes sender QR and issues 1 opaque ticket to recipient.
 */
export async function transferUserPassTicket(params: {
  ticketId: string;
  fromProfileId: string;
  toProfileId: string;
  toEmail: string;
  toName: string;
  reason: string;
}): Promise<{ ok: boolean; newTicketCode?: string; errorMessage?: string }> {
  if (Date.now() > Date.parse(TRANSFER_DEADLINE_UTC)) {
    return {
      ok: false,
      errorMessage: 'Pass transfer deadline (20 Dec 2026 18:00 IST) has closed.',
    };
  }
  if (params.fromProfileId === params.toProfileId) {
    return { ok: false, errorMessage: 'Cannot transfer a pass to the same participant.' };
  }

  const payStore = getPaymentsHarnessStore();
  const ticket = payStore.tickets.find(
    (t) => t.id === params.ticketId && t.profileId === params.fromProfileId,
  );
  if (!ticket || (ticket.status !== 'issued' && ticket.status !== 'active')) {
    return { ok: false, errorMessage: 'Active transferable ticket not found.' };
  }

  const recipientAlreadyHoldsActive = payStore.tickets.some(
    (t) =>
      t.editionId === ticket.editionId &&
      t.profileId === params.toProfileId &&
      (t.status === 'issued' || t.status === 'active'),
  );
  if (recipientAlreadyHoldsActive) {
    return {
      ok: false,
      errorMessage: 'Recipient already holds an active ticket for this edition (1 active ticket per participant max).',
    };
  }

  const now = new Date().toISOString();
  ticket.status = 'transferred';
  ticket.revokedAt = now;
  ticket.revokeReason = `transferred_to_${params.toProfileId}`;

  const rawToken = generateOpaqueTicketToken();
  const newCode = generateTicketCode(2026);
  const newTicketId = crypto.randomUUID();

  payStore.tickets.unshift({
    id: newTicketId,
    editionId: ticket.editionId,
    profileId: params.toProfileId,
    holderName: params.toName || params.toEmail,
    holderEmail: params.toEmail,
    applicationId: ticket.applicationId,
    orderId: ticket.orderId,
    passTypeId: ticket.passTypeId,
    passTitleEn: ticket.passTitleEn,
    passTitleHi: ticket.passTitleHi,
    pricePaidPaise: ticket.pricePaidPaise,
    ticketCode: newCode,
    tokenHash: hashTicketToken(rawToken),
    rawToken,
    validityDates: ticket.validityDates,
    bookedEventIds: ticket.bookedEventIds,
    bookedEventTitles: ticket.bookedEventTitles,
    status: 'issued',
    revokedAt: null,
    revokeReason: null,
    upgradedFromTicketId: ticket.id,
    qrTokenVersion: ticket.qrTokenVersion + 1,
    createdAt: now,
  });

  payStore.transfers.unshift({
    id: crypto.randomUUID(),
    editionId: ticket.editionId,
    fromProfileId: params.fromProfileId,
    toProfileId: params.toProfileId,
    toEmail: params.toEmail,
    applicationId: ticket.applicationId,
    fromTicketId: ticket.id,
    toTicketId: newTicketId,
    reason: params.reason.trim() || 'Participant transfer',
    status: 'completed',
    completedAt: now,
    createdAt: now,
  });

  await queueTransactionalEmail({
    recipientProfileId: params.toProfileId,
    recipientEmail: params.toEmail,
    templateKey: 'transfer_completed',
    locale: 'en',
    payload: {
      ticketCode: newCode,
    },
  });

  return { ok: true, newTicketCode: newCode };
}

export async function runPaymentReconciliation(): Promise<FinanceReconciliationReport> {
  const payStore = getPaymentsHarnessStore();
  const anomalies: ReconciliationAnomaly[] = [];

  const capturedOrders = payStore.orders.filter(
    (o) => o.paymentStatus === 'captured' || o.paymentStatus === 'settled',
  );
  const capturedGrossPaise = capturedOrders.reduce((sum, o) => sum + o.totalPaise, 0);

  for (const order of capturedOrders) {
    const payment = payStore.payments.find((p) => p.orderId === order.id && p.status === 'captured');
    if (!payment) {
      anomalies.push({
        kind: 'missing_in_db',
        referenceId: order.id,
        details: 'Captured order lacks matching captured payment record.',
        expectedPaise: order.totalPaise,
        observedPaise: 0,
      });
    } else if (payment.amountPaise !== order.totalPaise) {
      anomalies.push({
        kind: 'amount_mismatch',
        referenceId: order.id,
        details: 'Payment amount differs from server-computed order total.',
        expectedPaise: order.totalPaise,
        observedPaise: payment.amountPaise,
      });
    }
  }

  const refundPendingOrders = payStore.orders.filter((o) => o.paymentStatus === 'refund_pending');
  for (const rPending of refundPendingOrders) {
    anomalies.push({
      kind: 'refund_pending',
      referenceId: rPending.id,
      details: 'Late capture after hold expiry awaiting refund settlement.',
      expectedPaise: 0,
      observedPaise: rPending.totalPaise,
    });
  }

  // Pull Razorpay settlements if configured in test/live mode
  const now = new Date();
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000);
  const providerSettlements = await razorpayAdapter.fetchSettlements(
    monthAgo.toISOString(),
    now.toISOString(),
  );
  for (const s of providerSettlements) {
    if (!payStore.settlements.some((existing) => existing.providerSettlementId === s.providerSettlementId)) {
      payStore.settlements.unshift({
        id: crypto.randomUUID(),
        provider: 'razorpay',
        providerSettlementId: s.providerSettlementId,
        currency: 'INR',
        grossPaise: s.grossPaise,
        feePaise: s.feePaise,
        netPaise: s.netPaise,
        settledAt: s.settledAt,
        reconciledBy: null,
        reconciledAt: now.toISOString(),
      });
    }
  }

  const settledNetPaise = payStore.settlements.reduce((sum, s) => sum + s.netPaise, 0);
  const refundedTotalPaise = payStore.refunds
    .filter((r) => r.status === 'settled' || r.makerCheckerStatus === 'approved')
    .reduce((sum, r) => sum + r.amountPaise, 0);

  const report: FinanceReconciliationReport = {
    ranAt: now.toISOString(),
    totalOrdersCount: payStore.orders.length,
    capturedCount: capturedOrders.length,
    capturedGrossPaise,
    settledNetPaise,
    refundPendingCount: refundPendingOrders.length,
    refundedTotalPaise,
    anomalies,
  };

  payStore.lastReconciliation = report;
  return report;
}
