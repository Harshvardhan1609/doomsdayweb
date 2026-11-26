import { getPaidLaunchGateState, type PaidLaunchGateEvaluation } from '@/lib/payments/gates';
import { razorpayAdapter } from '@/lib/payments/razorpay';
import {
  getPaymentsHarnessStore,
  type FinanceReconciliationReport,
  type LedgerEntryRecord,
  type OrderRecord,
  type PaymentRecord,
  type RefundRecord,
  type SettlementRecord,
  type TransferRecord,
} from '@/lib/server/payments-store';
import { requireRole } from '@/lib/server/authz';

export interface FinanceAdminSnapshot {
  runtimeMode: 'razorpay_live' | 'razorpay_test' | 'sandbox';
  launchGateState: PaidLaunchGateEvaluation;
  taxInvoiceBlockedReason: string;
  orders: OrderRecord[];
  payments: PaymentRecord[];
  settlements: SettlementRecord[];
  ledgerEntries: LedgerEntryRecord[];
  refunds: RefundRecord[];
  transfers: TransferRecord[];
  lastReconciliation: FinanceReconciliationReport | null;
}

export async function getFinanceAdminSnapshot(): Promise<FinanceAdminSnapshot> {
  await requireRole(['super_admin', 'director', 'finance'], { requireMfa: true });
  const payStore = getPaymentsHarnessStore();
  const launchGateState = await getPaidLaunchGateState();

  return {
    runtimeMode: razorpayAdapter.getMode(),
    launchGateState,
    taxInvoiceBlockedReason:
      'Blocked: accountant must confirm legal entity PAN/GSTIN, invoicing entity name, and applicable SAC code/GST rate before tax-invoice PDF generation is enabled.',
    orders: payStore.orders,
    payments: payStore.payments,
    settlements: payStore.settlements,
    ledgerEntries: payStore.ledgerEntries,
    refunds: payStore.refunds,
    transfers: payStore.transfers,
    lastReconciliation: payStore.lastReconciliation,
  };
}
