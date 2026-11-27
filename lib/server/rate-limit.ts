import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { logServerEvent } from '@/lib/server/logger';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: string;
}

// Process-local fallback window used ONLY when the Postgres rate-limit RPC is not yet pushed
const fallbackWindows = new Map<string, { count: number; resetAtMs: number }>();

export function resetFallbackRateLimiterForTests() {
  fallbackWindows.clear();
}

export async function enforceRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowSeconds: number,
  correlationId: string,
): Promise<RateLimitResult> {
  const isHarness =
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production';

  if (!isHarness) {
    try {
      const admin = createSupabaseAdminClient();
      let timer: ReturnType<typeof setTimeout> | null = null;
      const rpcPromise = admin.rpc('check_and_increment_rate_limit', {
        p_bucket_key: bucketKey,
        p_max_attempts: maxAttempts,
        p_window_seconds: windowSeconds,
      });
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('rate_limit_timeout')), 1000);
      });
      const { data, error } = await Promise.race([rpcPromise, timeoutPromise]).finally(() => {
        if (timer) clearTimeout(timer);
      });

      if (!error && Array.isArray(data) && data[0]) {
        const row = data[0] as { allowed: boolean; remaining: number; reset_at: string };
        return {
          allowed: Boolean(row.allowed),
          remaining: Number(row.remaining),
          resetAt: String(row.reset_at),
        };
      }

      if (error) {
        logServerEvent('warn', 'rate_limit_rpc_fallback', correlationId, {
          bucketKey,
          reason: error.message,
        });
      }
    } catch (err) {
      logServerEvent('warn', 'rate_limit_admin_unavailable', correlationId, {
        bucketKey,
        reason: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  // Deterministic sliding-bucket fallback
  const nowMs = Date.now();
  const windowMs = windowSeconds * 1000;
  const existing = fallbackWindows.get(bucketKey);

  if (!existing || existing.resetAtMs <= nowMs) {
    const resetAtMs = nowMs + windowMs;
    fallbackWindows.set(bucketKey, { count: 1, resetAtMs });
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - 1),
      resetAt: new Date(resetAtMs).toISOString(),
    };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= maxAttempts,
    remaining: Math.max(0, maxAttempts - existing.count),
    resetAt: new Date(existing.resetAtMs).toISOString(),
  };
}
