import crypto from 'node:crypto';
import type {
  CreateProviderOrderInput,
  CreateProviderOrderResult,
  CreateProviderRefundInput,
  CreateProviderRefundResult,
  PaymentProviderAdapter,
  PaymentRuntimeMode,
  ProviderPaymentSnapshot,
  ProviderSettlementRecord,
} from './types';

function getWebhookSecret(): string {
  const configured = (process.env.RAZORPAY_WEBHOOK_SECRET ?? '').trim();
  if (configured) return configured;
  if (process.env.NODE_ENV !== 'production' || process.env.E2E_TEST_HARNESS === '1') {
    // Deterministic sandbox signing key strictly for local/CI webhook HMAC tests (never used for live keys)
    return 'sinverse_sandbox_webhook_secret_dev_only';
  }
  throw new Error('RAZORPAY_WEBHOOK_SECRET is required in production.');
}

function getRazorpayAuthCredentials(): { keyId: string; keySecret: string; mode: PaymentRuntimeMode } | null {
  const keyId = (process.env.RAZORPAY_KEY_ID ?? '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET ?? '').trim();

  if (!keyId || !keySecret || process.env.E2E_TEST_HARNESS === '1' || process.env.RAZORPAY_MODE === 'sandbox') {
    return null;
  }

  if (keyId.startsWith('rzp_live_')) {
    if (process.env.NODE_ENV !== 'production' || process.env.RAZORPAY_MODE === 'test') {
      throw new Error('Refusing rzp_live_* credentials outside production runtime.');
    }
    return { keyId, keySecret, mode: 'razorpay_live' };
  }

  return { keyId, keySecret, mode: 'razorpay_test' };
}

export function signWebhookBodyWithSecret(rawBody: string, secret: string = getWebhookSecret()): string {
  return crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
}

export class RazorpayPaymentAdapter implements PaymentProviderAdapter {
  public readonly providerName = 'razorpay' as const;

  public getMode(): PaymentRuntimeMode {
    return getRazorpayAuthCredentials()?.mode ?? 'sandbox';
  }

  public async createOrder(input: CreateProviderOrderInput): Promise<CreateProviderOrderResult> {
    if (input.currency !== 'INR') {
      throw new Error(`Unsupported currency ${input.currency}; only INR is accepted.`);
    }
    if (!Number.isInteger(input.amountPaise) || input.amountPaise <= 0) {
      throw new Error('Order amount must be a positive integer in paise.');
    }

    const creds = getRazorpayAuthCredentials();
    if (!creds) {
      return {
        provider: 'razorpay',
        mode: 'sandbox',
        providerOrderId: `order_sbx_${input.orderId.replaceAll('-', '').slice(0, 14)}`,
        amountPaise: input.amountPaise,
        currency: 'INR',
        checkoutKeyId: null,
      };
    }

    const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`, 'utf8').toString('base64');
    const res = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountPaise,
        currency: 'INR',
        receipt: input.receipt.slice(0, 40),
        notes: input.notes,
      }),
    });

    if (!res.ok) {
      const bodyText = await res.text();
      throw new Error(`Razorpay order creation failed (${res.status}): ${bodyText.slice(0, 240)}`);
    }

    const data = (await res.json()) as { id: string; amount: number; currency: string };
    return {
      provider: 'razorpay',
      mode: creds.mode,
      providerOrderId: data.id,
      amountPaise: data.amount,
      currency: 'INR',
      checkoutKeyId: creds.keyId,
    };
  }

  public verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
    if (!signatureHeader || !rawBody) return false;
    const expectedHex = signWebhookBodyWithSecret(rawBody, getWebhookSecret());
    const provided = signatureHeader.trim();
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const providedBuf = Buffer.from(provided, 'hex');
    if (expectedBuf.length !== 32 || providedBuf.length !== 32) {
      return false;
    }
    return crypto.timingSafeEqual(expectedBuf, providedBuf);
  }

  public async fetchPaymentStatus(providerPaymentId: string): Promise<ProviderPaymentSnapshot> {
    const creds = getRazorpayAuthCredentials();
    if (!creds) {
      return {
        providerPaymentId,
        providerOrderId: '',
        amountPaise: 0,
        currency: 'INR',
        status: 'captured',
        captured: true,
      };
    }

    const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`, 'utf8').toString('base64');
    const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(providerPaymentId)}`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) {
      throw new Error(`Razorpay fetchPaymentStatus failed (${res.status}).`);
    }
    const data = (await res.json()) as {
      id: string;
      order_id: string;
      amount: number;
      currency: string;
      status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
      captured: boolean;
    };
    return {
      providerPaymentId: data.id,
      providerOrderId: data.order_id,
      amountPaise: data.amount,
      currency: data.currency,
      status: data.status,
      captured: Boolean(data.captured),
    };
  }

  public async createRefund(input: CreateProviderRefundInput): Promise<CreateProviderRefundResult> {
    const creds = getRazorpayAuthCredentials();
    if (!creds) {
      return {
        providerRefundId: `rfnd_sbx_${crypto.randomBytes(7).toString('hex')}`,
        status: 'processed',
      };
    }

    const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`, 'utf8').toString('base64');
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(input.providerPaymentId)}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: input.amountPaise,
          notes: input.notes,
        }),
      },
    );
    if (!res.ok) {
      const bodyText = await res.text();
      throw new Error(`Razorpay refund failed (${res.status}): ${bodyText.slice(0, 240)}`);
    }
    const data = (await res.json()) as { id: string; status: string };
    return {
      providerRefundId: data.id,
      status: data.status === 'processed' ? 'processed' : 'pending',
    };
  }

  public async fetchSettlements(fromIso: string, toIso: string): Promise<ProviderSettlementRecord[]> {
    const creds = getRazorpayAuthCredentials();
    if (!creds) {
      return [];
    }
    const fromSec = Math.floor(Date.parse(fromIso) / 1000);
    const toSec = Math.floor(Date.parse(toIso) / 1000);
    const auth = Buffer.from(`${creds.keyId}:${creds.keySecret}`, 'utf8').toString('base64');
    const res = await fetch(`https://api.razorpay.com/v1/settlements?from=${fromSec}&to=${toSec}&count=100`, {
      headers: { Authorization: `Basic ${auth}` },
    });
    if (!res.ok) {
      throw new Error(`Razorpay fetchSettlements failed (${res.status}).`);
    }
    const data = (await res.json()) as {
      items?: { id: string; amount: number; fees?: number; created_at: number }[];
    };
    return (data.items ?? []).map((item) => {
      const feePaise = item.fees ?? 0;
      return {
        providerSettlementId: item.id,
        grossPaise: item.amount + feePaise,
        feePaise,
        netPaise: item.amount,
        settledAt: new Date(item.created_at * 1000).toISOString(),
      };
    });
  }
}

export const razorpayAdapter = new RazorpayPaymentAdapter();
