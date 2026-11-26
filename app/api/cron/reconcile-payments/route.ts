import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { runPaymentReconciliation } from '@/lib/server/payments-store';
import { logServerEvent } from '@/lib/server/logger';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const expectedSecret = (process.env.CRON_SECRET ?? '').trim();
  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!expectedSecret) {
    return NextResponse.json(
      { ok: false, message: 'CRON_SECRET not configured.' },
      { status: 503 },
    );
  }

  const expectedBuf = Buffer.from(expectedSecret, 'utf8');
  const providedBuf = Buffer.from(token, 'utf8');
  if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
    return NextResponse.json({ ok: false, message: 'Unauthorized cron request.' }, { status: 401 });
  }

  const report = await runPaymentReconciliation();
  logServerEvent('info', 'payment_reconciliation_cron_complete', crypto.randomUUID(), {
    capturedCount: report.capturedCount,
    capturedGrossPaise: report.capturedGrossPaise,
    anomaliesCount: report.anomalies.length,
  });

  return NextResponse.json({ ok: true, report });
}
