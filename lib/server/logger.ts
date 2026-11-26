import crypto from 'node:crypto';
import { maskEmail, maskPhone } from '@/lib/domain/pii';

export { maskEmail, maskPhone };

export function createCorrelationId(): string {
  return crypto.randomUUID();
}

export function sanitizeForLog(record: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    const lower = key.toLowerCase();
    if (lower.includes('email')) {
      out[key] = typeof value === 'string' ? maskEmail(value) : '***';
    } else if (lower.includes('phone') || lower.includes('mobile')) {
      out[key] = typeof value === 'string' ? maskPhone(value) : '****';
    } else if (lower.includes('token') || lower.includes('secret') || lower.includes('key') || lower.includes('password')) {
      out[key] = '[REDACTED]';
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function logServerEvent(
  level: 'info' | 'warn' | 'error',
  event: string,
  correlationId: string,
  meta: Record<string, unknown> = {},
) {
  const payload = {
    ts: new Date().toISOString(),
    level,
    event,
    correlationId,
    ...sanitizeForLog(meta),
  };
  if (level === 'error') {
    console.error(JSON.stringify(payload));
  } else if (level === 'warn') {
    console.warn(JSON.stringify(payload));
  } else {
    console.info(JSON.stringify(payload));
  }
}

export type ActionResult<T = void> =
  | { ok: true; data: T; correlationId: string }
  | {
      ok: false;
      error: string;
      code?: string;
      fieldErrors?: Record<string, string>;
      correlationId: string;
    };
