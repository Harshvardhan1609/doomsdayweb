-- Migration 001400: Payments Idempotency, Atomic Fulfilment RPC, Maker/Checker Approvals & Ticket Revocation

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS idempotency_key text UNIQUE,
  ADD COLUMN IF NOT EXISTS application_id uuid REFERENCES public.applications(id),
  ADD COLUMN IF NOT EXISTS reservation_id uuid REFERENCES public.reservations(id),
  ADD COLUMN IF NOT EXISTS terms_snapshot jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.refunds
  ADD COLUMN IF NOT EXISTS second_approver_id uuid REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS maker_checker_status text NOT NULL DEFAULT 'pending_maker'
    CHECK (maker_checker_status IN ('pending_maker', 'pending_checker', 'approved', 'rejected'));

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'refunds_maker_checker_distinct_check'
  ) THEN
    ALTER TABLE public.refunds
      ADD CONSTRAINT refunds_maker_checker_distinct_check
      CHECK (
        maker_checker_status <> 'approved'
        OR (requested_by IS NOT NULL AND approved_by IS NOT NULL AND requested_by <> approved_by)
      );
  END IF;
END
$$;

ALTER TABLE public.ledger_entries
  ADD COLUMN IF NOT EXISTS requested_by uuid REFERENCES public.profiles(id);

ALTER TABLE public.transfers
  ADD COLUMN IF NOT EXISTS from_ticket_id uuid REFERENCES public.tickets(id),
  ADD COLUMN IF NOT EXISTS to_ticket_id uuid REFERENCES public.tickets(id),
  ADD COLUMN IF NOT EXISTS reason text;

ALTER TABLE public.tickets
  ADD COLUMN IF NOT EXISTS upgraded_from_ticket_id uuid REFERENCES public.tickets(id),
  ADD COLUMN IF NOT EXISTS qr_token_version integer NOT NULL DEFAULT 1;

-- Atomic Webhook Fulfilment RPC: verifies exact amount & currency, deduplicates provider_event_id,
-- converts unexpired holds cleanly or routes expired-hold late payments to refund_pending without overselling.
CREATE OR REPLACE FUNCTION public.fulfill_paid_order(
  p_order_id uuid,
  p_provider text,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_provider_event_id text,
  p_event_type text,
  p_amount_paise integer,
  p_currency text,
  p_token_hash text,
  p_ticket_code text,
  p_raw_payload jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_event_id uuid;
  v_order public.orders%ROWTYPE;
  v_app public.applications%ROWTYPE;
  v_res public.reservations%ROWTYPE;
  v_payment_id uuid;
  v_bucket RECORD;
  v_active_used integer := 0;
  v_need_qty integer := 1;
  v_hold_still_valid boolean := true;
  v_ticket_id uuid;
  v_ev_id text;
  v_item_count integer := 0;
BEGIN
  -- 1. Deduplicate provider webhook event cleanly
  INSERT INTO public.payment_events (
    provider, provider_event_id, event_type, signature_verified, payload, processed_at
  )
  VALUES (
    p_provider, p_provider_event_id, p_event_type, true, COALESCE(p_raw_payload, '{}'::jsonb), now()
  )
  ON CONFLICT (provider, provider_event_id) DO NOTHING
  RETURNING id INTO v_event_id;

  IF v_event_id IS NULL THEN
    RETURN jsonb_build_object('ok', true, 'idempotent_duplicate', true);
  END IF;

  -- 2. Lock order row
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'ORDER_NOT_FOUND', 'error_message', 'Order does not exist.');
  END IF;

  IF v_order.payment_status IN ('captured', 'settled') THEN
    SELECT id INTO v_ticket_id
    FROM public.tickets
    WHERE order_id = v_order.id AND status IN ('issued', 'active')
    LIMIT 1;
    RETURN jsonb_build_object('ok', true, 'already_fulfilled', true, 'ticket_id', v_ticket_id);
  END IF;

  -- 3. Strict amount & currency check (paise INR)
  IF upper(COALESCE(p_currency, '')) <> v_order.currency OR p_amount_paise <> v_order.total_paise THEN
    INSERT INTO public.payments (
      order_id, provider, provider_order_id, provider_payment_id, currency, amount_paise, status, raw_metadata
    )
    VALUES (
      v_order.id, p_provider, p_provider_order_id, p_provider_payment_id, COALESCE(p_currency, 'INR'),
      GREATEST(p_amount_paise, 0), 'disputed',
      jsonb_build_object('mismatch', true, 'expected_paise', v_order.total_paise, 'received_paise', p_amount_paise)
    )
    ON CONFLICT (provider, provider_order_id) DO UPDATE
      SET status = 'disputed', provider_payment_id = COALESCE(EXCLUDED.provider_payment_id, public.payments.provider_payment_id);

    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'AMOUNT_MISMATCH',
      'error_message', format('Expected %s %s, received %s %s.', v_order.currency, v_order.total_paise, p_currency, p_amount_paise)
    );
  END IF;

  -- 4. Record or update payment as captured
  INSERT INTO public.payments (
    order_id, provider, provider_order_id, provider_payment_id, currency, amount_paise, status, captured_at, raw_metadata
  )
  VALUES (
    v_order.id, p_provider, p_provider_order_id, p_provider_payment_id, v_order.currency, p_amount_paise, 'captured', now(),
    COALESCE(p_raw_payload, '{}'::jsonb)
  )
  ON CONFLICT (provider, provider_order_id) DO UPDATE
    SET provider_payment_id = COALESCE(EXCLUDED.provider_payment_id, public.payments.provider_payment_id),
        status = 'captured',
        captured_at = COALESCE(public.payments.captured_at, now())
  RETURNING id INTO v_payment_id;

  UPDATE public.payment_events SET payment_id = v_payment_id WHERE id = v_event_id;

  -- 5. Verify reservation hold OR re-check bucket capacities safely before confirmation
  SELECT * INTO v_app FROM public.applications WHERE id = v_order.application_id FOR UPDATE;
  SELECT * INTO v_res FROM public.reservations WHERE id = v_order.reservation_id FOR UPDATE;

  IF v_res.id IS NULL OR v_res.status <> 'held' OR v_res.expires_at <= now() THEN
    -- Hold expired before capture -> lock target buckets and check whether seats still remain!
    FOR v_bucket IN
      SELECT cb.*
      FROM public.capacity_buckets cb
      WHERE cb.edition_id = v_order.edition_id
        AND (
          (v_app.id IS NOT NULL AND cb.bucket_type = 'day' AND cb.target_date = ANY(v_app.chosen_dates))
          OR (v_app.id IS NOT NULL AND cb.bucket_type = 'competition' AND cb.event_id = ANY(v_app.selected_events || v_app.reserve_events || v_app.reserved_common_events))
        )
      ORDER BY cb.id ASC
      FOR UPDATE
    LOOP
      SELECT COALESCE(SUM(ri.quantity), 0)::integer INTO v_active_used
      FROM public.reservation_items ri
      JOIN public.reservations r ON r.id = ri.reservation_id
      WHERE ri.capacity_bucket_id = v_bucket.id
        AND (r.status = 'confirmed' OR (r.status = 'held' AND r.expires_at > now()));

      IF v_active_used + v_need_qty > v_bucket.total_capacity THEN
        v_hold_still_valid := false;
      END IF;
    END LOOP;
  END IF;

  IF NOT v_hold_still_valid THEN
    -- Never oversell: mark order refund_pending, queue refund & audit ledger
    UPDATE public.orders SET payment_status = 'refund_pending' WHERE id = v_order.id;

    INSERT INTO public.refunds (
      order_id, payment_id, currency, amount_paise, reason, status, maker_checker_status, requested_by, created_by
    )
    VALUES (
      v_order.id, v_payment_id, v_order.currency, v_order.total_paise,
      'late_payment_hold_expired', 'requested', 'pending_checker', v_order.buyer_profile_id, v_order.buyer_profile_id
    );

    INSERT INTO public.ledger_entries (
      edition_id, entry_type, direction, currency, amount_paise, is_restricted_liability,
      reference_table, reference_id, description, requested_by, created_by
    )
    VALUES (
      v_order.edition_id, 'pass_receipt', 'credit', v_order.currency, v_order.total_paise, true,
      'orders', v_order.id, 'Late capture after hold expiry (pending automatic/checker refund)',
      v_order.buyer_profile_id, v_order.buyer_profile_id
    );

    INSERT INTO public.message_outbox (
      edition_id, recipient_profile_id, recipient_email, template_key, locale, payload
    )
    VALUES (
      v_order.edition_id,
      v_order.buyer_profile_id,
      COALESCE((SELECT email FROM public.profiles WHERE id = v_order.buyer_profile_id), 'participant@sinverse.in'),
      'refund_initiated',
      'en',
      jsonb_build_object('orderId', v_order.id, 'totalPaise', v_order.total_paise, 'note', 'Reservation hold expired prior to payment confirmation; automatic refund initiated.')
    );

    RETURN jsonb_build_object(
      'ok', false,
      'refund_pending', true,
      'error_code', 'HOLD_EXPIRED_REFUND_PENDING',
      'error_message', 'Seat hold expired before payment settlement and inventory is full; marked refund_pending.'
    );
  END IF;

  -- 6. Confirm reservation & application, record append-only pass_receipt ledger entry
  IF v_res.id IS NOT NULL THEN
    UPDATE public.reservations SET status = 'confirmed' WHERE id = v_res.id;
  END IF;

  IF v_app.id IS NOT NULL THEN
    IF v_app.status = 'held' THEN
      UPDATE public.applications SET status = 'payment_pending' WHERE id = v_app.id;
    END IF;
    UPDATE public.applications SET status = 'confirmed' WHERE id = v_app.id;
  END IF;

  UPDATE public.orders SET payment_status = 'captured' WHERE id = v_order.id;

  INSERT INTO public.ledger_entries (
    edition_id, entry_type, direction, currency, amount_paise, is_restricted_liability,
    reference_table, reference_id, description, created_by
  )
  VALUES (
    v_order.edition_id, 'pass_receipt', 'credit', v_order.currency, v_order.total_paise, false,
    'orders', v_order.id, format('Pass order %s captured via %s', left(v_order.id::text, 8), p_provider), v_order.buyer_profile_id
  );

  -- 7. Revoke any existing active ticket for this person/edition (supports clean upgrades)
  UPDATE public.tickets
  SET status = 'revoked', revoked_at = now(), revoke_reason = 'superseded_by_new_issue'
  WHERE edition_id = v_order.edition_id
    AND profile_id = v_order.buyer_profile_id
    AND status IN ('issued', 'active');

  -- 8. Issue exactly one active ticket with opaque token hash (zero PII stored in QR hash)
  SELECT pass_type_id INTO v_ev_id FROM public.order_items WHERE order_id = v_order.id LIMIT 1;

  INSERT INTO public.tickets (
    edition_id, profile_id, application_id, order_id, pass_type_id,
    ticket_code, token_hash, validity_dates, status, created_by
  )
  VALUES (
    v_order.edition_id,
    v_order.buyer_profile_id,
    v_order.application_id,
    v_order.id,
    COALESCE(v_ev_id, COALESCE(v_app.pass_type_id, 'day')),
    p_ticket_code,
    p_token_hash,
    COALESCE(v_app.chosen_dates, ARRAY['2026-12-24'::date]),
    'issued',
    v_order.buyer_profile_id
  )
  RETURNING id INTO v_ticket_id;

  -- Issue ticket entitlements
  IF v_app.id IS NOT NULL THEN
    FOREACH v_ev_id IN ARRAY COALESCE(v_app.selected_events, '{}'::text[]) || COALESCE(v_app.reserve_events, '{}'::text[])
    LOOP
      INSERT INTO public.ticket_entitlements (ticket_id, event_id, entitlement_kind, status)
      VALUES (v_ticket_id, v_ev_id, 'competitive_choice', 'active')
      ON CONFLICT (ticket_id, event_id) DO NOTHING;
    END LOOP;

    FOREACH v_ev_id IN ARRAY COALESCE(v_app.reserved_common_events, '{}'::text[])
    LOOP
      INSERT INTO public.ticket_entitlements (ticket_id, event_id, entitlement_kind, status)
      VALUES (v_ticket_id, v_ev_id, 'common_reserved', 'active')
      ON CONFLICT (ticket_id, event_id) DO NOTHING;
    END LOOP;
  END IF;

  INSERT INTO public.message_outbox (
    edition_id, recipient_profile_id, recipient_email, template_key, locale, payload
  )
  VALUES (
    v_order.edition_id,
    v_order.buyer_profile_id,
    COALESCE((SELECT email FROM public.profiles WHERE id = v_order.buyer_profile_id), 'participant@sinverse.in'),
    'payment_receipt',
    'en',
    jsonb_build_object('orderId', v_order.id, 'ticketCode', p_ticket_code, 'totalPaise', v_order.total_paise)
  );

  RETURN jsonb_build_object(
    'ok', true,
    'order_id', v_order.id,
    'payment_id', v_payment_id,
    'ticket_id', v_ticket_id,
    'ticket_code', p_ticket_code
  );
END;
$$;

-- Atomic Ticket Revocation for Refund or Transfer
CREATE OR REPLACE FUNCTION public.revoke_ticket_and_set_status(
  p_ticket_id uuid,
  p_new_status text,
  p_reason text,
  p_actor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ticket public.tickets%ROWTYPE;
BEGIN
  IF p_new_status NOT IN ('revoked', 'transferred', 'refunded') THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_STATUS');
  END IF;

  SELECT * INTO v_ticket FROM public.tickets WHERE id = p_ticket_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'TICKET_NOT_FOUND');
  END IF;

  UPDATE public.tickets
  SET status = p_new_status,
      revoked_at = COALESCE(revoked_at, now()),
      revoke_reason = COALESCE(p_reason, p_new_status)
  WHERE id = p_ticket_id;

  UPDATE public.ticket_entitlements
  SET status = 'revoked'
  WHERE ticket_id = p_ticket_id;

  INSERT INTO public.audit_log (
    actor_id, action, table_name, record_id, after_data
  )
  VALUES (
    p_actor_id, 'UPDATE', 'tickets', p_ticket_id::text,
    jsonb_build_object('status', p_new_status, 'ticket_code', v_ticket.ticket_code, 'reason', COALESCE(p_reason, p_new_status))
  );

  RETURN jsonb_build_object('ok', true, 'ticket_id', p_ticket_id, 'status', p_new_status);
END;
$$;
