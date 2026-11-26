export type PaymentProviderName = 'razorpay';

export type PaymentRuntimeMode = 'razorpay_live' | 'razorpay_test' | 'sandbox';

export interface CreateProviderOrderInput {
  orderId: string;
  amountPaise: number;
  currency: 'INR';
  receipt: string;
  notes: Record<string, string>;
}

export interface CreateProviderOrderResult {
  provider: PaymentProviderName;
  mode: PaymentRuntimeMode;
  providerOrderId: string;
  amountPaise: number;
  currency: 'INR';
  checkoutKeyId: string | null;
}

export interface ProviderPaymentSnapshot {
  providerPaymentId: string;
  providerOrderId: string;
  amountPaise: number;
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded';
  captured: boolean;
}

export interface ProviderSettlementRecord {
  providerSettlementId: string;
  grossPaise: number;
  feePaise: number;
  netPaise: number;
  settledAt: string;
}

export interface CreateProviderRefundInput {
  providerPaymentId: string;
  amountPaise: number;
  notes: Record<string, string>;
}

export interface CreateProviderRefundResult {
  providerRefundId: string;
  status: 'processed' | 'pending';
}

export interface PaymentProviderAdapter {
  readonly providerName: PaymentProviderName;
  getMode(): PaymentRuntimeMode;
  createOrder(input: CreateProviderOrderInput): Promise<CreateProviderOrderResult>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
  fetchPaymentStatus(providerPaymentId: string): Promise<ProviderPaymentSnapshot>;
  createRefund(input: CreateProviderRefundInput): Promise<CreateProviderRefundResult>;
  fetchSettlements(fromIso: string, toIso: string): Promise<ProviderSettlementRecord[]>;
}
