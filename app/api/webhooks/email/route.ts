import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';

const webhookSchema = z.object({
  outboxId: z.string().uuid(),
  provider: z.string().default('resend'),
  providerMessageId: z.string().optional(),
  eventType: z.enum(['delivered', 'bounced', 'complained', 'failed']),
  raw: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  const configuredSecret = process.env.EMAIL_WEBHOOK_SECRET;
  if (!configuredSecret) {
    return NextResponse.json({ error: 'Webhook endpoint unconfigured.' }, { status: 503 });
  }

  const providedSecret = req.headers.get('x-webhook-secret') ?? '';
  if (providedSecret !== configuredSecret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid webhook payload.' }, { status: 400 });
  }

  try {
    const admin = createSupabaseAdminClient();
    await admin.from('message_deliveries').insert({
      outbox_id: parsed.data.outboxId,
      provider: parsed.data.provider,
      provider_message_id: parsed.data.providerMessageId ?? null,
      delivery_status: parsed.data.eventType,
      raw_event: parsed.data.raw ?? {},
    });

    await admin
      .from('message_outbox')
      .update({
        status: parsed.data.eventType === 'delivered' ? 'sent' : 'failed',
      })
      .eq('id', parsed.data.outboxId);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Persistence unavailable.' }, { status: 500 });
  }
}
