import { NextResponse } from 'next/server';
import { processRazorpayWebhookRaw } from '@/lib/server/payments-store';
import { logServerEvent } from '@/lib/server/logger';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const correlationId = crypto.randomUUID();
  const rawBody = await request.text();
  const signatureHeader = request.headers.get('x-razorpay-signature');
  const eventIdHeader = request.headers.get('x-razorpay-event-id');

  const result = await processRazorpayWebhookRaw({
    rawBody,
    signatureHeader,
    eventIdHeader,
  });

  if (!result.ok) {
    logServerEvent('warn', 'razorpay_webhook_rejected', correlationId, {
      statusCode: result.statusCode,
      errorCode: result.errorCode,
    });
    return NextResponse.json(
      { ok: false, errorCode: result.errorCode, message: result.errorMessage },
      { status: result.statusCode },
    );
  }

  logServerEvent('info', 'razorpay_webhook_processed', correlationId, {
    idempotentDuplicate: Boolean(result.idempotentDuplicate),
    refundPending: Boolean(result.refundPending),
  });

  return NextResponse.json({
    ok: true,
    idempotentDuplicate: Boolean(result.idempotentDuplicate),
    refundPending: Boolean(result.refundPending),
    ticketCode: result.ticketCode ?? null,
  });
}
