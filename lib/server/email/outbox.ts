import crypto from 'node:crypto';
import { createSupabaseAdminClient } from '@/lib/server/supabase/admin';
import { EDITION_ID } from '@/lib/domain/seed-catalogue';
import { logServerEvent, maskEmail } from '@/lib/server/logger';

export type OutboxTemplateKey =
  | 'acknowledgement'
  | 'changes_requested'
  | 'approval_hold_invitation'
  | 'hold_expiring'
  | 'waitlist_offer'
  | 'schedule_change'
  | 'payment_receipt'
  | 'refund_initiated'
  | 'transfer_completed';

interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderTransactionalTemplate(
  templateKey: OutboxTemplateKey,
  locale: 'en' | 'hi',
  payload: Record<string, unknown>,
): RenderedEmail {
  const isHi = locale === 'hi';
  const ref = String(payload.applicationId ?? payload.recordId ?? 'SINVERSE').slice(0, 8);
  const note = payload.note ? String(payload.note) : '';
  const totalInr =
    typeof payload.totalPaise === 'number'
      ? `₹${Math.round(payload.totalPaise / 100).toLocaleString('en-IN')}`
      : '';

  const defs: Record<OutboxTemplateKey, { subjectEn: string; subjectHi: string; bodyEn: string; bodyHi: string }> = {
    acknowledgement: {
      subjectEn: `[SINVERSE DOOMSDAY] Application Received (Ref: ${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] आवेदन प्राप्त हुआ (Ref: ${ref})`,
      bodyEn: `Your registration application (Ref: ${ref}) has been recorded for 24–25 Dec 2026 (Jodhpur). Track updates in your Participant Dashboard.`,
      bodyHi: `आपका पंजीकरण आवेदन (Ref: ${ref}) 24–25 दिसंबर 2026 (जोधपुर) हेतु दर्ज कर लिया गया है। डैशबोर्ड पर स्थिति देखें।`,
    },
    changes_requested: {
      subjectEn: `[SINVERSE DOOMSDAY] Action Needed on Application (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] आवेदन में संशोधन आवश्यक (${ref})`,
      bodyEn: `Please update your registration application (${ref}). Reviewer note: ${note || 'Verify missing consent or roster details.'}`,
      bodyHi: `कृपया अपना आवेदन (${ref}) अद्यतन करें। टिप्पणी: ${note || 'सहमति या रोस्टर विवरण पूरा करें।'}`,
    },
    approval_hold_invitation: {
      subjectEn: `[SINVERSE DOOMSDAY] Seat Hold Active — 24h Window (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] सीट होल्ड सक्रिय — 24 घंटे (${ref})`,
      bodyEn: `Eligibility verified for ${ref}. A 24-hour inventory hold is active${totalInr ? ` (Total: ${totalInr})` : ''}. Payment checkout opens once launch gates are verified.`,
      bodyHi: `आवेदन ${ref} स्वीकृत। 24 घंटे का सीट होल्ड सक्रिय है${totalInr ? ` (कुल: ${totalInr})` : ''}। लॉन्च अनुमति के बाद भुगतान खुलेगा।`,
    },
    hold_expiring: {
      subjectEn: `[SINVERSE DOOMSDAY] Reminder: Your 24h Hold Expires Soon (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] अनुस्मारक: आपका सीट होल्ड शीघ्र समाप्त होगा (${ref})`,
      bodyEn: `Your temporary seat hold (${ref}) expires shortly. Complete pending actions on your dashboard to avoid waitlist release.`,
      bodyHi: `आपका अस्थायी सीट होल्ड (${ref}) शीघ्र समाप्त होने वाला है। कृपया डैशबोर्ड पर आवश्यक चरण पूरे करें।`,
    },
    waitlist_offer: {
      subjectEn: `[SINVERSE DOOMSDAY] Waitlist Opening Offered (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] प्रतीक्षा सूची से सीट उपलब्ध (${ref})`,
      bodyEn: `A slot opened for your waitlisted application (${ref}). Accept and lock your 24-hour hold from your dashboard.`,
      bodyHi: `प्रतीक्षा सूची आवेदन (${ref}) के लिए स्थान उपलब्ध हुआ है। डैशबोर्ड पर जाकर अपना 24-घंटे का होल्ड सक्रिय करें।`,
    },
    schedule_change: {
      subjectEn: `[SINVERSE DOOMSDAY] Timetable Update Notice (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] समय-सारणी अद्यतन सूचना (${ref})`,
      bodyEn: `A proposed schedule adjustment affects your saved/registered session. ${note || 'Review /schedule for updated IST timings.'}`,
      bodyHi: `आपकी चयनित श्रेणी के समय में प्रस्तावित परिवर्तन हुआ है। कृपया /schedule पर अद्यतन समय देखें।`,
    },
    payment_receipt: {
      subjectEn: `[SINVERSE DOOMSDAY] Payment Receipt & Digital Pass Issued (${String(payload.ticketCode ?? ref)})`,
      subjectHi: `[SINVERSE DOOMSDAY] भुगतान रसीद और डिजिटल पास जारी (${String(payload.ticketCode ?? ref)})`,
      bodyEn: `Payment received${totalInr ? ` (${totalInr} INR)` : ''}. Your opaque digital festival pass ${String(payload.ticketCode ?? '')} is now available in your dashboard.`,
      bodyHi: `भुगतान प्राप्त हुआ${totalInr ? ` (${totalInr} INR)` : ''}। आपका डिजिटल पास ${String(payload.ticketCode ?? '')} डैशबोर्ड में उपलब्ध है।`,
    },
    refund_initiated: {
      subjectEn: `[SINVERSE DOOMSDAY] Refund Queued (${ref})`,
      subjectHi: `[SINVERSE DOOMSDAY] धनवापसी प्रक्रिया प्रारंभ (${ref})`,
      bodyEn: `Refund initiated${totalInr ? ` (${totalInr} INR)` : ''}. ${note || 'Approved refunds settle through Razorpay back to your original payment source.'}`,
      bodyHi: `धनवापसी प्रक्रिया प्रारंभ हुई है${totalInr ? ` (${totalInr} INR)` : ''}। ${note || 'धनराशि मूल भुगतान माध्यम पर वापस आएगी।'}`,
    },
    transfer_completed: {
      subjectEn: `[SINVERSE DOOMSDAY] Pass Transfer Completed (${String(payload.ticketCode ?? ref)})`,
      subjectHi: `[SINVERSE DOOMSDAY] पास स्थानांतरण पूर्ण (${String(payload.ticketCode ?? ref)})`,
      bodyEn: `Pass transfer completed. Previous QR credential was permanently revoked and a new opaque pass ${String(payload.ticketCode ?? '')} was issued.`,
      bodyHi: `पास स्थानांतरण पूर्ण हुआ। पिछला QR कोड निरस्त कर नया पास ${String(payload.ticketCode ?? '')} जारी किया गया है।`,
    },
  };

  const t = defs[templateKey];
  const subject = isHi ? t.subjectHi : t.subjectEn;
  const plainBody = isHi ? t.bodyHi : t.bodyEn;
  const text = `${plainBody}\n\nOrganised by SIN School of AI (SIN Technologies)\nManage preferences: https://sinverse.in/account`;

  const html = `
  <div style="background:#07120e;color:#ffffff;padding:24px;font-family:Inter,Arial,sans-serif;border:1px solid #c7b484;border-radius:4px;">
    <p style="font-size:11px;letter-spacing:2px;color:#c7b484;text-transform:uppercase;margin:0 0 8px;">SINVERSE DOOMSDAY · THE LAST PROTOCOL</p>
    <h1 style="font-size:18px;color:#f3e6c7;margin:0 0 12px;">${escapeHtml(subject)}</h1>
    <p style="font-size:14px;line-height:1.6;color:#e3ede3;margin:0 0 16px;">${escapeHtml(plainBody)}</p>
    <p style="font-size:12px;color:#c9c4ad;border-top:1px solid #173a2e;padding-top:12px;margin:0;">
      24–25 December 2026 · Jodhpur · Organised by SIN School of AI (a wing of SIN Technologies)
    </p>
  </div>`;

  return { subject, text, html };
}

export interface QueuedEmailResult {
  outboxId: string;
  status: 'queued' | 'sent' | 'failed';
}

/**
 * Queues a transactional email in message_outbox and dispatches via Resend ONLY if
 * RESEND_API_KEY and OUTBOX_LIVE_SEND=true are explicitly configured.
 */
export async function queueTransactionalEmail(params: {
  recipientProfileId?: string | null;
  recipientEmail: string;
  templateKey: OutboxTemplateKey;
  locale?: 'en' | 'hi';
  payload?: Record<string, unknown>;
  correlationId?: string;
}): Promise<QueuedEmailResult> {
  const locale = params.locale === 'hi' ? 'hi' : 'en';
  const payload = params.payload ?? {};
  const rendered = renderTransactionalTemplate(params.templateKey, locale, payload);
  const outboxId = crypto.randomUUID();
  const correlationId = params.correlationId ?? outboxId;

  let status: 'queued' | 'sent' | 'failed' = 'queued';
  let providerMessageId: string | null = null;

  const resendKey = process.env.RESEND_API_KEY;
  const liveEnabled = process.env.OUTBOX_LIVE_SEND === 'true';

  if (resendKey && liveEnabled) {
    try {
      const fromAddress = process.env.OUTBOX_FROM_EMAIL || 'SINVERSE DOOMSDAY <noreply@sinverse.in>';
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.recipientEmail],
          subject: rendered.subject,
          text: rendered.text,
          html: rendered.html,
        }),
      });
      if (res.ok) {
        const body = (await res.json()) as { id?: string };
        status = 'sent';
        providerMessageId = body.id ?? null;
      } else {
        status = 'failed';
      }
    } catch {
      status = 'failed';
    }
  }

  const isHarness =
    process.env.E2E_TEST_HARNESS === '1' && process.env.NODE_ENV !== 'production';

  if (!isHarness) {
    try {
      const admin = createSupabaseAdminClient();
      await Promise.race([
        admin.from('message_outbox').insert({
          id: outboxId,
          edition_id: EDITION_ID,
          recipient_profile_id: params.recipientProfileId ?? null,
          recipient_email: params.recipientEmail,
          template_key: params.templateKey,
          locale,
          payload: {
            ...payload,
            subject: rendered.subject,
          },
          status,
          attempts: status === 'queued' ? 0 : 1,
          next_attempt_at:
            status === 'failed'
              ? new Date(Date.now() + 5 * 60_000).toISOString()
              : new Date().toISOString(),
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 1000)),
      ]);

      if (providerMessageId) {
        await Promise.race([
          admin.from('message_deliveries').insert({
            outbox_id: outboxId,
            provider: 'resend',
            provider_message_id: providerMessageId,
            delivery_status: 'queued',
            raw_event: { source: 'resend_send' },
          }),
          new Promise<void>((resolve) => setTimeout(resolve, 1000)),
        ]);
      }
    } catch {
      // Non-fatal in harness / unpushed DB environments
    }
  }

  logServerEvent('info', 'outbox_queued', correlationId, {
    outboxId,
    templateKey: params.templateKey,
    status,
    recipient: maskEmail(params.recipientEmail),
  });

  return { outboxId, status };
}
