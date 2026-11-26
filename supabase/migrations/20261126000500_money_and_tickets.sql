-- Migration 000500: Money, Append-Only Ledger, Refunds, Transfers, Tickets & Check-in

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  buyer_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  delegation_id uuid REFERENCES public.delegations(id),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  subtotal_paise integer NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise integer NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  total_paise integer NOT NULL CHECK (total_paise >= 0),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (
    payment_status IN ('pending', 'authorized', 'captured', 'settled', 'failed', 'refund_pending', 'refunded', 'cancelled')
  ),
  terms_version integer NOT NULL DEFAULT 1,
  terms_accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS orders_buyer_status_idx ON public.orders (buyer_profile_id, payment_status);
CREATE INDEX IF NOT EXISTS orders_edition_status_idx ON public.orders (edition_id, payment_status);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.applications(id),
  pass_type_id text REFERENCES public.pass_types(id),
  pass_price_version_id uuid REFERENCES public.pass_price_versions(id),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_paise integer NOT NULL CHECK (unit_price_paise >= 0),
  line_total_paise integer NOT NULL CHECK (line_total_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS order_items_app_idx ON public.order_items (application_id);

CREATE TRIGGER trg_order_items_updated_at
  BEFORE UPDATE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_order_id text NOT NULL,
  provider_payment_id text,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  amount_paise integer NOT NULL CHECK (amount_paise >= 0),
  status text NOT NULL DEFAULT 'created' CHECK (
    status IN ('created', 'authorized', 'captured', 'failed', 'refunded', 'disputed')
  ),
  captured_at timestamptz,
  raw_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (provider, provider_order_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS payments_provider_payment_unique_idx
  ON public.payments (provider, provider_payment_id)
  WHERE provider_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payments_order_status_idx ON public.payments (order_id, status);

CREATE TRIGGER trg_payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.payment_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_event_id text NOT NULL,
  event_type text NOT NULL,
  payment_id uuid REFERENCES public.payments(id) ON DELETE SET NULL,
  signature_verified boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  processed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS payment_events_payment_idx ON public.payment_events (payment_id, processed_at);

CREATE TABLE IF NOT EXISTS public.settlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL,
  provider_settlement_id text NOT NULL UNIQUE,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  gross_paise integer NOT NULL CHECK (gross_paise >= 0),
  fee_paise integer NOT NULL DEFAULT 0 CHECK (fee_paise >= 0),
  net_paise integer NOT NULL CHECK (net_paise >= 0),
  settled_at timestamptz NOT NULL,
  reconciled_by uuid REFERENCES public.profiles(id),
  reconciled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_settlements_updated_at
  BEFORE UPDATE ON public.settlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  entry_type text NOT NULL CHECK (
    entry_type IN ('pass_receipt', 'stall_fee', 'sponsor_cash', 'processing_fee', 'refund', 'deposit_liability', 'deposit_refund', 'adjustment')
  ),
  direction text NOT NULL CHECK (direction IN ('credit', 'debit')),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  amount_paise integer NOT NULL CHECK (amount_paise >= 0),
  is_restricted_liability boolean NOT NULL DEFAULT false,
  reference_table text NOT NULL,
  reference_id uuid NOT NULL,
  description text NOT NULL,
  approved_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS ledger_entries_edition_type_idx ON public.ledger_entries (edition_id, entry_type, created_at DESC);
CREATE INDEX IF NOT EXISTS ledger_entries_ref_idx ON public.ledger_entries (reference_table, reference_id);

DROP TRIGGER IF EXISTS trg_ledger_entries_immutable ON public.ledger_entries;
CREATE TRIGGER trg_ledger_entries_immutable
  BEFORE UPDATE OR DELETE ON public.ledger_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_append_only_mutation();

CREATE TABLE IF NOT EXISTS public.refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES public.payments(id),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'initiated', 'settled', 'rejected')),
  requested_by uuid REFERENCES public.profiles(id),
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  provider_refund_id text UNIQUE,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS refunds_order_status_idx ON public.refunds (order_id, status);

CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON public.refunds
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  from_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  to_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  application_id uuid NOT NULL REFERENCES public.applications(id),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'eligibility_checked', 'completed', 'rejected')),
  approved_by uuid REFERENCES public.profiles(id),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  CHECK (from_profile_id <> to_profile_id)
);

CREATE INDEX IF NOT EXISTS transfers_edition_status_idx ON public.transfers (edition_id, status);

CREATE TRIGGER trg_transfers_updated_at
  BEFORE UPDATE ON public.transfers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Tickets: opaque token hash only (no PII), one active ticket per person per edition
CREATE TABLE IF NOT EXISTS public.tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  application_id uuid NOT NULL REFERENCES public.applications(id),
  order_id uuid REFERENCES public.orders(id),
  pass_type_id text NOT NULL REFERENCES public.pass_types(id),
  ticket_code text NOT NULL UNIQUE,
  token_hash text NOT NULL UNIQUE,
  validity_dates date[] NOT NULL,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'active', 'used', 'revoked', 'transferred', 'refunded')),
  revoked_at timestamptz,
  revoke_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS tickets_one_active_per_person_edition_idx
  ON public.tickets (edition_id, profile_id)
  WHERE status IN ('issued', 'active');
CREATE INDEX IF NOT EXISTS tickets_profile_idx ON public.tickets (profile_id, status);

CREATE TRIGGER trg_tickets_updated_at
  BEFORE UPDATE ON public.tickets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.ticket_entitlements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id),
  entitlement_kind text NOT NULL CHECK (entitlement_kind IN ('included', 'common_reserved', 'competitive_choice')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'used')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (ticket_id, event_id)
);

CREATE TRIGGER trg_ticket_entitlements_updated_at
  BEFORE UPDATE ON public.ticket_entitlements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.checkin_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  ticket_id uuid NOT NULL REFERENCES public.tickets(id) ON DELETE CASCADE,
  room_id text REFERENCES public.venue_rooms(id),
  scan_date date NOT NULL,
  event_kind text NOT NULL CHECK (event_kind IN ('entry', 'exit', 're_entry', 'room_entry', 'denied')),
  denial_reason text,
  lane_code text,
  scanned_by uuid REFERENCES public.profiles(id),
  scanned_at timestamptz NOT NULL DEFAULT now(),
  is_offline_sync boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS checkin_events_ticket_date_idx ON public.checkin_events (ticket_id, scan_date, scanned_at DESC);

CREATE TABLE IF NOT EXISTS public.offline_reconciliation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  device_id text NOT NULL,
  batch_id text NOT NULL UNIQUE,
  records_total integer NOT NULL DEFAULT 0,
  conflicts_found integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reconciled', 'requires_review')),
  reconciled_by uuid REFERENCES public.profiles(id),
  reconciled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_offline_reconciliation_updated_at
  BEFORE UPDATE ON public.offline_reconciliation
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
