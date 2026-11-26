import crypto from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { PASSES } from '@/lib/config/passes';
import { setHarnessPaidLaunchGateOverride } from '@/lib/payments/gates';
import { signWebhookBodyWithSecret } from '@/lib/payments/razorpay';
import {
  approveOrRejectRefundChecker,
  createServerCheckoutOrder,
  getPaymentsHarnessStore,
  getTicketsForUser,
  processRazorpayWebhookRaw,
  requestRefundMaker,
  resetPaymentsHarnessStore,
  runPaymentReconciliation,
  transferUserPassTicket,
  upgradeUserPassTicket,
} from '@/lib/server/payments-store';
import { getRegistrationHarnessStore, runHarnessAtomicHold } from '@/lib/server/registration-store';
import { buildOpaqueQrPayload, generateOpaqueTicketToken, hashTicketToken } from '@/lib/domain/tickets';

const ALLOW_GATES = {
  allowed: true,
  paidSalesFlagEnabled: true,
  blockedReasons: [],
  gates: [
    { slug: 'venue', name: 'Venue', status: 'approved', hasEvidence: true },
    { slug: 'legal_merchant_entity', name: 'Merchant', status: 'approved', hasEvidence: true },
    { slug: 'approved_prices', name: 'Prices', status: 'approved', hasEvidence: true },
    { slug: 'refund_terms', name: 'Refund Terms', status: 'approved', hasEvidence: true },
    { slug: 'refund_funding', name: 'Refund Reserve', status: 'approved', hasEvidence: true },
  ],
};

function seedHeldApplication(params?: { expiredHold?: boolean; bucketFull?: boolean }) {
  const regStore = getRegistrationHarnessStore();
  regStore.applications = [];
  regStore.waitlist = [];
  regStore.buckets.set('day-2026-12-24', { bucketKey: 'day-2026-12-24', totalCapacity: 800, usedCount: 0 });
  regStore.buckets.set('day-2026-12-25', { bucketKey: 'day-2026-12-25', totalCapacity: 800, usedCount: 0 });
  regStore.buckets.set('event-robotics', { bucketKey: 'event-robotics', totalCapacity: 50, usedCount: 0 });

  const appId = crypto.randomUUID();
  const userId = crypto.randomUUID();
  regStore.applications.push({
    id: appId,
    applicantProfileId: userId,
    applicantEmail: 'buyer.test@jodhpur.edu.in',
    applicantName: 'Karan Singh',
    flowType: 'student',
    passTypeId: 'competitor',
    chosenDates: ['2026-12-24', '2026-12-25'],
    division: 'college',
    institutionId: null,
    institutionName: 'IIT Jodhpur',
    delegationId: null,
    delegationCode: null,
    facultyEscortName: null,
    facultyEscortContact: null,
    is18Plus: true,
    guardianConsentStatus: 'not_required',
    guardianName: null,
    guardianPhone: null,
    emergencyContactName: null,
    emergencyContactPhone: null,
    auditionPaths: {},
    selectedEvents: ['robotics'],
    reserveEvents: [],
    reservedCommonEvents: [],
    delegationMembers: [],
    status: 'submitted',
    reviewNotes: null,
    computedTotalPaise: PASSES.competitor.publicPricePaise,
    draftVersion: 1,
    termsVersion: 1,
    termsAcceptedAt: new Date().toISOString(),
    reservationExpiresAt: null,
    waitlistRank: null,
    idempotencyKey: null,
    revisionHistory: [],
    missingItems: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const hold = runHarnessAtomicHold(appId);
  expect(hold.ok).toBe(true);

  if (params?.expiredHold) {
    const app = regStore.applications.find((a) => a.id === appId)!;
    app.reservationExpiresAt = new Date(Date.now() - 60_000).toISOString();
  }
  if (params?.bucketFull) {
    regStore.buckets.set('event-robotics', { bucketKey: 'event-robotics', totalCapacity: 1, usedCount: 1 });
  }

  return { appId, userId };
}

describe('Prompt 8 Payment Gateway, Webhooks, Opaque Tickets & Maker/Checker Acceptance', () => {
  beforeEach(() => {
    resetPaymentsHarnessStore();
    setHarnessPaidLaunchGateOverride(null);
  });

  it('blocks server order creation when launch gates or paid_sales_enabled are unapproved', async () => {
    const { appId, userId } = seedHeldApplication();
    const res = await createServerCheckoutOrder({
      actorId: userId,
      actorEmail: 'buyer.test@jodhpur.edu.in',
      actorName: 'Karan Singh',
      applicationId: appId,
      acceptedTermsVersion: 1,
    });
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe('LAUNCH_GATES_BLOCKED');
  });

  it('rejects invalid webhook signatures, prevents amount mismatches, and deduplicates exact webhooks', async () => {
    process.env.E2E_TEST_HARNESS = '1';
    setHarnessPaidLaunchGateOverride(ALLOW_GATES);
    const { appId, userId } = seedHeldApplication();

    const orderRes = await createServerCheckoutOrder({
      actorId: userId,
      actorEmail: 'buyer.test@jodhpur.edu.in',
      actorName: 'Karan Singh',
      applicationId: appId,
      acceptedTermsVersion: 1,
    });
    expect(orderRes.ok).toBe(true);
    const order = orderRes.order!;
    expect(order.totalPaise).toBe(PASSES.competitor.publicPricePaise);

    // 1. Invalid HMAC signature -> 401
    const rawBody = JSON.stringify({
      event: 'order.paid',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_1',
            order_id: order.providerOrderId,
            amount: order.totalPaise,
            currency: 'INR',
          },
        },
      },
    });
    const badSig = await processRazorpayWebhookRaw({
      rawBody,
      signatureHeader: '0'.repeat(64),
      eventIdHeader: 'evt_bad_sig',
    });
    expect(badSig.ok).toBe(false);
    expect(badSig.statusCode).toBe(401);

    // 2. Mismatched amount webhook -> 400 disputed, ZERO ticket issued
    const tamperedBody = JSON.stringify({
      event: 'order.paid',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_tampered',
            order_id: order.providerOrderId,
            amount: 100,
            currency: 'INR',
          },
        },
      },
    });
    const mismatchRes = await processRazorpayWebhookRaw({
      rawBody: tamperedBody,
      signatureHeader: signWebhookBodyWithSecret(tamperedBody),
      eventIdHeader: 'evt_mismatch_1',
    });
    expect(mismatchRes.ok).toBe(false);
    expect(mismatchRes.errorCode).toBe('AMOUNT_MISMATCH');
    expect(await getTicketsForUser(userId)).toHaveLength(0);

    // 3. Valid webhook issues 1 opaque ticket without PII inside QR payload
    const validSig = signWebhookBodyWithSecret(rawBody);
    const paid1 = await processRazorpayWebhookRaw({
      rawBody,
      signatureHeader: validSig,
      eventIdHeader: 'evt_paid_1',
    });
    expect(paid1.ok).toBe(true);
    expect(paid1.ticketCode).toBeDefined();

    // 4. Duplicate & second payment webhook stays strictly idempotent (still 1 ticket!)
    const paidDup = await processRazorpayWebhookRaw({
      rawBody,
      signatureHeader: validSig,
      eventIdHeader: 'evt_paid_1',
    });
    expect(paidDup.idempotentDuplicate).toBe(true);

    const tickets = await getTicketsForUser(userId);
    expect(tickets).toHaveLength(1);
    expect(tickets[0]!.qrPayload).toMatch(/^sinv1:[A-Za-z0-9_-]{16,}$/);
    expect(tickets[0]!.qrPayload).not.toContain('buyer.test');
    expect(tickets[0]!.qrPayload).not.toContain('Karan');

    const recon = await runPaymentReconciliation();
    expect(recon.capturedCount).toBe(1);
    expect(recon.capturedGrossPaise).toBe(order.totalPaise);
    expect(recon.anomalies).toHaveLength(0);
  });

  it('marks late payment after hold expiry on full inventory as refund_pending without overselling', async () => {
    process.env.E2E_TEST_HARNESS = '1';
    setHarnessPaidLaunchGateOverride(ALLOW_GATES);
    const { appId, userId } = seedHeldApplication();

    const orderRes = await createServerCheckoutOrder({
      actorId: userId,
      actorEmail: 'buyer.test@jodhpur.edu.in',
      actorName: 'Karan Singh',
      applicationId: appId,
      acceptedTermsVersion: 1,
    });
    const order = orderRes.order!;

    // Simulate hold expiry AND bucket capacity full before capture webhook arrives
    const regStore = getRegistrationHarnessStore();
    regStore.applications.find((a) => a.id === appId)!.reservationExpiresAt = new Date(
      Date.now() - 120_000,
    ).toISOString();
    regStore.buckets.set('event-robotics', { bucketKey: 'event-robotics', totalCapacity: 1, usedCount: 1 });

    const lateBody = JSON.stringify({
      event: 'order.paid',
      payload: {
        payment: {
          entity: {
            id: 'pay_late_1',
            order_id: order.providerOrderId,
            amount: order.totalPaise,
            currency: 'INR',
          },
        },
      },
    });
    const lateRes = await processRazorpayWebhookRaw({
      rawBody: lateBody,
      signatureHeader: signWebhookBodyWithSecret(lateBody),
      eventIdHeader: 'evt_late_1',
    });
    expect(lateRes.ok).toBe(true);
    expect(lateRes.refundPending).toBe(true);
    expect(await getTicketsForUser(userId)).toHaveLength(0);

    const store = getPaymentsHarnessStore();
    expect(store.orders.find((o) => o.id === order.id)?.paymentStatus).toBe('refund_pending');
    expect(store.refunds[0]?.reason).toBe('late_payment_hold_expired');
  });

  it('enforces upgrade/transfer QR revocation and maker/checker 2-person refund approval', async () => {
    process.env.E2E_TEST_HARNESS = '1';
    setHarnessPaidLaunchGateOverride(ALLOW_GATES);
    const { appId, userId } = seedHeldApplication();

    const orderRes = await createServerCheckoutOrder({
      actorId: userId,
      actorEmail: 'buyer.test@jodhpur.edu.in',
      actorName: 'Karan Singh',
      applicationId: appId,
      acceptedTermsVersion: 1,
    });
    const order = orderRes.order!;
    const rawBody = JSON.stringify({
      event: 'order.paid',
      payload: {
        payment: {
          entity: {
            id: 'pay_test_up',
            order_id: order.providerOrderId,
            amount: order.totalPaise,
            currency: 'INR',
          },
        },
      },
    });
    await processRazorpayWebhookRaw({
      rawBody,
      signatureHeader: signWebhookBodyWithSecret(rawBody),
      eventIdHeader: 'evt_up_1',
    });

    const initialTicket = (await getTicketsForUser(userId))[0]!;
    const upg = await upgradeUserPassTicket({
      ticketId: initialTicket.id,
      actorId: userId,
      targetPassTypeId: 'multi',
    });
    expect(upg.ok).toBe(true);

    const store = getPaymentsHarnessStore();
    const oldTicketRow = store.tickets.find((t) => t.id === initialTicket.id)!;
    expect(oldTicketRow.status).toBe('revoked');

    const activeTicket = store.tickets.find((t) => t.profileId === userId && t.status === 'issued')!;
    const recipientId = crypto.randomUUID();
    const tr = await transferUserPassTicket({
      ticketId: activeTicket.id,
      fromProfileId: userId,
      toProfileId: recipientId,
      toEmail: 'recipient@jodhpur.edu.in',
      toName: 'Neha Joshi',
      reason: 'Illness substitution',
    });
    expect(tr.ok).toBe(true);
    expect(store.tickets.find((t) => t.id === activeTicket.id)?.status).toBe('transferred');

    // Maker creates refund -> self-approval rejected -> distinct checker approves cleanly
    const maker = requestRefundMaker({ orderId: order.id, actorId: 'maker-fin-1', reason: 'Duplicate order' });
    expect(maker.ok).toBe(true);
    const selfApprove = await approveOrRejectRefundChecker({
      refundId: maker.refund!.id,
      checkerId: 'maker-fin-1',
      decision: 'approved',
    });
    expect(selfApprove.ok).toBe(false);

    const checkerApprove = await approveOrRejectRefundChecker({
      refundId: maker.refund!.id,
      checkerId: 'checker-director-2',
      decision: 'approved',
    });
    expect(checkerApprove.ok).toBe(true);
    expect(store.orders.find((o) => o.id === order.id)?.paymentStatus).toBe('refunded');

    // Check raw token hashing entropy (128-bit base64url)
    const tok = generateOpaqueTicketToken();
    expect(tok.length).toBeGreaterThanOrEqual(21);
    expect(hashTicketToken(tok)).toHaveLength(64);
    expect(buildOpaqueQrPayload(tok)).toBe(`sinv1:${tok}`);
  });
});
