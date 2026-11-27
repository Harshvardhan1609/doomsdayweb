import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import { getFeatureFlags } from '@/lib/config/flags';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

export const REQUIRED_PAYMENT_LAUNCH_GATE_SLUGS = [
  'venue',
  'legal_merchant_entity',
  'approved_prices',
  'refund_terms',
  'refund_funding',
] as const;

export type RequiredPaymentGateSlug = (typeof REQUIRED_PAYMENT_LAUNCH_GATE_SLUGS)[number];

export interface PaidGateDetail {
  slug: string;
  name: string;
  status: string;
  hasEvidence: boolean;
}

export interface PaidLaunchGateEvaluation {
  allowed: boolean;
  paidSalesFlagEnabled: boolean;
  blockedReasons: string[];
  gates: PaidGateDetail[];
}

// Fail-closed test override storage strictly for Vitest/Playwright E2E harness
const globalWithGateOverride = globalThis as typeof globalThis & {
  __sinversePaidGateOverride?: PaidLaunchGateEvaluation | null;
};

export function setHarnessPaidLaunchGateOverride(value: PaidLaunchGateEvaluation | null): void {
  globalWithGateOverride.__sinversePaidGateOverride = value;
}

export function assertRazorpayEnvironmentSafety(): void {
  const keyId = (process.env.RAZORPAY_KEY_ID ?? '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET ?? '').trim();
  const isProdRuntime =
    process.env.NODE_ENV === 'production' &&
    process.env.E2E_TEST_HARNESS !== '1' &&
    process.env.RAZORPAY_MODE !== 'test';

  if (keyId.startsWith('rzp_live_') && !isProdRuntime) {
    throw new Error(
      'SECURITY VIOLATION: Live Razorpay key (rzp_live_*) must never be configured in dev, staging, or test environments.',
    );
  }
  if (keyId && !keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is required when RAZORPAY_KEY_ID is configured.');
  }
}

export async function getPaidLaunchGateState(): Promise<PaidLaunchGateEvaluation> {
  assertRazorpayEnvironmentSafety();

  if (process.env.E2E_TEST_HARNESS === '1' && globalWithGateOverride.__sinversePaidGateOverride) {
    return globalWithGateOverride.__sinversePaidGateOverride;
  }

  const isHarness =
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production';

  let paidSalesFlagEnabled = getFeatureFlags().paid_sales_enabled;
  const blockedReasons: string[] = [];

  if (!isHarness) {
    try {
      const admin = createSupabaseAdminClient();
      const { data: flagRow } = await Promise.race([
        admin.from('feature_flags').select('enabled').eq('key', 'paid_sales_enabled').maybeSingle(),
        new Promise<{ data: null }>((resolve) => setTimeout(() => resolve({ data: null }), 1200)),
      ]);
      if (flagRow && typeof flagRow.enabled === 'boolean') {
        paidSalesFlagEnabled = flagRow.enabled;
      }
    } catch {
      // Keep fail-closed env/default flag value
    }
  }

  if (!paidSalesFlagEnabled) {
    blockedReasons.push('paid_sales_enabled feature flag is false.');
  }

  let gates: PaidGateDetail[] = REQUIRED_PAYMENT_LAUNCH_GATE_SLUGS.map((slug) => ({
    slug,
    name: slug,
    status: 'unapproved',
    hasEvidence: false,
  }));

  if (!isHarness) {
    try {
      const admin = createSupabaseAdminClient();
      const { data, error } = await Promise.race([
        admin
          .from('launch_gates')
          .select('slug, name, status, evidence')
          .eq('edition_id', EDITION_ID)
          .in('slug', [...REQUIRED_PAYMENT_LAUNCH_GATE_SLUGS]),
        new Promise<{ data: null; error: Error }>((resolve) =>
          setTimeout(() => resolve({ data: null, error: new Error('timeout') }), 1200),
        ),
      ]);

      if (!error && data && data.length > 0) {
        const bySlug = new Map(data.map((g) => [g.slug, g]));
        gates = REQUIRED_PAYMENT_LAUNCH_GATE_SLUGS.map((slug) => {
          const row = bySlug.get(slug);
          return {
            slug,
            name: row?.name ?? slug,
            status: row?.status ?? 'unapproved',
            hasEvidence: Boolean(row?.evidence && row.evidence.trim().length > 0),
          };
        });
      }
    } catch {
      // Keep fail-closed unapproved defaults when admin client is unavailable
    }
  }

  for (const gate of gates) {
    if (gate.status !== 'approved' || !gate.hasEvidence) {
      blockedReasons.push(`Launch gate '${gate.slug}' requires approved status with evidence.`);
    }
  }

  return {
    allowed: paidSalesFlagEnabled && blockedReasons.length === 0,
    paidSalesFlagEnabled,
    blockedReasons,
    gates,
  };
}
