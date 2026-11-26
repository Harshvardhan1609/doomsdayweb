# SINVERSE DOOMSDAY — Payments & Finance Operations Runbook

> Scope: Prompt 8 (`lib/payments/`, `app/api/webhooks/razorpay/route.ts`, `app/api/cron/reconcile-payments/route.ts`, `app/admin/finance/page.tsx`, `supabase/migrations/20261126001400_payments_tickets_pwa_and_maker_checker.sql`).

## 1. Test vs. Live Environment Separation
- **Test / Sandbox Mode (`NODE_ENV !== 'production'` or `RAZORPAY_MODE=test|sandbox`):**
  - Only `rzp_test_*` keys or local sandbox mode may be active.
  - `assertRazorpayEnvironmentSafety()` in `lib/payments/gates.ts` throws an immediate hard error if any `rzp_live_*` key is present in non-production, dev, staging, or CI environments.
- **Production Live Mode:**
  - Configure `RAZORPAY_MODE=live`, `RAZORPAY_KEY_ID=rzp_live_...`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` exclusively in production vault secrets.
  - Never expose `RAZORPAY_KEY_SECRET` or `RAZORPAY_WEBHOOK_SECRET` in `NEXT_PUBLIC_*`, client logs, or CSV exports.

## 2. Launch Gate Enforcement (`assertPaidCheckoutAllowed`)
Before ANY paid checkout order is created on the server:
1. Feature flag `paid_sales_enabled` must be `true`.
2. All 5 required rows in `public.launch_gates` must be `status = 'approved'` with non-empty signed `evidence`:
   - `venue`
   - `legal_merchant_entity`
   - `approved_prices`
   - `refund_terms`
   - `refund_funding`

If any condition is unmet, `createServerCheckoutOrder()` rejects with `LAUNCH_GATES_BLOCKED` server-side regardless of client UI state.

## 3. Razorpay Webhook Endpoint & Secret Rotation
- Endpoint: `POST /api/webhooks/razorpay` (Node.js runtime, unparsed `await req.text()`).
- Verifies `X-Razorpay-Signature` via constant-time `crypto.timingSafeEqual` against HMAC-SHA256 using `RAZORPAY_WEBHOOK_SECRET`.
- Deduplicates events via `X-Razorpay-Event-Id` and `public.payment_events (provider, provider_event_id)`.
- Secret rotation: update `RAZORPAY_WEBHOOK_SECRET` in hosting vault, redeploy, and rotate in Razorpay Dashboard immediately after verification.

## 4. Late Payment / Hold Expiry Handling
- When a payment captures after the 24-hour reservation hold expired:
  1. `fulfill_paid_order` locks the target `capacity_buckets` rows deterministically.
  2. If sufficient capacity still exists, the reservation confirms and 1 opaque ticket is issued.
  3. If any bucket is full, **no seat is oversold**: `orders.payment_status` becomes `'refund_pending'`, a `refunds` row (`reason = 'late_payment_hold_expired'`) is inserted, an append-only restricted liability `ledger_entries` row is written, and `refund_initiated` email is queued.

## 5. Maker / Checker Refunds, Upgrades & Transfers
- **Refunds:** Initiated by buyer or Finance maker (`pending_checker`). Approval requires a **second, distinct** `finance` or `director` user (`requested_by <> approved_by`). Self-approval is rejected both in application logic and Postgres constraint `refunds_maker_checker_distinct_check`. Approval revokes any issued ticket QR immediately and calls Razorpay Refund API.
- **Upgrades:** Permitted until **10 Dec 2026 18:00 IST** (`UPGRADE_DEADLINE_UTC`). Revokes prior active ticket QR (`status = 'revoked'`) and issues 1 new opaque ticket.
- **Transfers:** Permitted until **20 Dec 2026 18:00 IST** (`TRANSFER_DEADLINE_UTC`). Validates recipient does not already hold an active ticket for the edition, revokes sender QR (`status = 'transferred'`), and issues 1 new opaque ticket to recipient.

## 6. Scheduled Reconciliation & Tax Invoice Blocker
- Cron job (`POST /api/cron/reconcile-payments`, protected by `CRON_SECRET` Bearer token) or Finance Admin **Run Provider Reconciliation** compares captured order totals against `payments` & `settlements`, surfacing any anomalies cleanly.
- **Tax / GST Invoice Blocker:** Tax invoice PDF generation remains intentionally blocked in `/admin/finance` until legal/accounting confirms legal entity PAN/GSTIN and exact SAC/GST rate rules.
