-- Migration 000700: People Ops (Volunteers / Doom Army, Sponsors, Vendors / Stalls)

CREATE TABLE IF NOT EXISTS public.volunteer_posts (
  id text PRIMARY KEY,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  title text NOT NULL,
  title_hi text NOT NULL,
  posts_per_shift integer NOT NULL CHECK (posts_per_shift > 0),
  requires_adult boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_volunteer_posts_updated_at
  BEFORE UPDATE ON public.volunteer_posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  shift_code text NOT NULL CHECK (shift_code IN ('A', 'B')),
  shift_date date NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  handover_minutes integer NOT NULL DEFAULT 30 CHECK (handover_minutes >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, shift_date, shift_code),
  CHECK (ends_at > starts_at)
);

CREATE TRIGGER trg_shifts_updated_at
  BEFORE UPDATE ON public.shifts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.volunteer_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id),
  full_name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  institution_or_course text,
  is_18_plus boolean NOT NULL DEFAULT false,
  preferred_post_1 text REFERENCES public.volunteer_posts(id),
  preferred_post_2 text REFERENCES public.volunteer_posts(id),
  preferred_shift text CHECK (preferred_shift IN ('A', 'B', 'either')),
  available_dates date[] NOT NULL DEFAULT '{}'::date[],
  training_available boolean NOT NULL DEFAULT false,
  drill_available boolean NOT NULL DEFAULT false,
  rehearsal_available boolean NOT NULL DEFAULT false,
  intake_channel text NOT NULL DEFAULT 'email_import' CHECK (intake_channel IN ('email_import', 'web_form')),
  status text NOT NULL DEFAULT 'received' CHECK (
    status IN ('received', 'screening', 'shortlisted', 'selected', 'reserve', 'declined', 'withdrawn')
  ),
  assigned_lead_id uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, email)
);

CREATE INDEX IF NOT EXISTS volunteer_applications_status_idx ON public.volunteer_applications (edition_id, status);

CREATE TRIGGER trg_volunteer_applications_updated_at
  BEFORE UPDATE ON public.volunteer_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Restricted table: volunteer resumes and ID/consent files
CREATE TABLE IF NOT EXISTS public.volunteer_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_application_id uuid NOT NULL REFERENCES public.volunteer_applications(id) ON DELETE CASCADE,
  doc_kind text NOT NULL CHECK (doc_kind IN ('resume_pdf', 'guardian_consent')),
  storage_path text NOT NULL,
  mime_type text NOT NULL DEFAULT 'application/pdf',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_volunteer_documents_updated_at
  BEFORE UPDATE ON public.volunteer_documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.shift_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id uuid NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  volunteer_application_id uuid NOT NULL REFERENCES public.volunteer_applications(id) ON DELETE CASCADE,
  post_id text NOT NULL REFERENCES public.volunteer_posts(id),
  supervisor_profile_id uuid REFERENCES public.profiles(id),
  is_relief boolean NOT NULL DEFAULT false,
  accepted_at timestamptz,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'confirmed', 'reassigned', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (shift_id, volunteer_application_id)
);

CREATE TRIGGER trg_shift_assignments_updated_at
  BEFORE UPDATE ON public.shift_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.volunteer_attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_assignment_id uuid NOT NULL REFERENCES public.shift_assignments(id) ON DELETE CASCADE,
  check_in_at timestamptz,
  check_out_at timestamptz,
  verified_minutes integer NOT NULL DEFAULT 0 CHECK (verified_minutes >= 0),
  verified_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_volunteer_attendance_updated_at
  BEFORE UPDATE ON public.volunteer_attendance
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  legal_name text NOT NULL,
  tier text NOT NULL CHECK (tier IN ('presenting', 'zone', 'community', 'in_kind', 'host')),
  approved_zone_id text REFERENCES public.zones(id),
  website_url text,
  alt_text text NOT NULL DEFAULT '',
  display_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'prospect' CHECK (
    status IN ('prospect', 'negotiation', 'signed', 'asset_approved', 'published', 'expired')
  ),
  is_published boolean NOT NULL DEFAULT false,
  visibility_starts_at timestamptz,
  visibility_ends_at timestamptz,
  owner_profile_id uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS sponsors_published_idx ON public.sponsors (edition_id, status, is_published);

CREATE TRIGGER trg_sponsors_updated_at
  BEFORE UPDATE ON public.sponsors
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.sponsor_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id uuid NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
  variant text NOT NULL CHECK (variant IN ('light', 'dark', 'monochrome')),
  private_storage_path text NOT NULL,
  public_storage_path text,
  rights_evidence text,
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_sponsor_assets_updated_at
  BEFORE UPDATE ON public.sponsor_assets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.sponsorship_packages (
  id text PRIMARY KEY,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('presenting', 'zone', 'community')),
  title text NOT NULL,
  quantity_planned integer NOT NULL CHECK (quantity_planned > 0),
  ask_paise integer NOT NULL CHECK (ask_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  included_bays integer NOT NULL DEFAULT 0 CHECK (included_bays >= 0),
  deliverables_summary text NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_sponsorship_packages_updated_at
  BEFORE UPDATE ON public.sponsorship_packages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.sponsorship_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id uuid NOT NULL REFERENCES public.sponsors(id) ON DELETE CASCADE,
  package_id text REFERENCES public.sponsorship_packages(id),
  contract_amount_paise integer NOT NULL CHECK (contract_amount_paise >= 0),
  cleared_amount_paise integer NOT NULL DEFAULT 0 CHECK (cleared_amount_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  daily_guest_comp_cap integer NOT NULL DEFAULT 0 CHECK (daily_guest_comp_cap >= 0 AND daily_guest_comp_cap <= 10),
  signed_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'signed', 'active', 'fulfilled', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_sponsorship_agreements_updated_at
  BEFORE UPDATE ON public.sponsorship_agreements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.sponsor_deliverables (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agreement_id uuid NOT NULL REFERENCES public.sponsorship_agreements(id) ON DELETE CASCADE,
  deliverable_title text NOT NULL,
  due_at timestamptz,
  completed_at timestamptz,
  evidence_url text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'scheduled', 'delivered', 'waived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_sponsor_deliverables_updated_at
  BEFORE UPDATE ON public.sponsor_deliverables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stalls (
  id text PRIMARY KEY,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  stall_code text NOT NULL UNIQUE,
  stall_type text NOT NULL CHECK (stall_type IN ('food', 'retail', 'creator', 'sponsor_bay')),
  size_label text NOT NULL,
  two_day_fee_paise integer NOT NULL CHECK (two_day_fee_paise >= 0),
  deposit_paise integer NOT NULL DEFAULT 100000 CHECK (deposit_paise >= 0),
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  is_paid_inventory boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'allocated', 'occupied', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS stalls_type_status_idx ON public.stalls (edition_id, stall_type, status);

CREATE TRIGGER trg_stalls_updated_at
  BEFORE UPDATE ON public.stalls
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.vendor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  applicant_profile_id uuid REFERENCES public.profiles(id),
  business_name text NOT NULL,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text NOT NULL,
  stall_type text NOT NULL CHECK (stall_type IN ('food', 'retail', 'creator')),
  products_summary text NOT NULL,
  power_requirement text,
  fssai_license_no text,
  docs_storage_path text,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'approved', 'allocated', 'declined', 'withdrawn')),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_vendor_applications_updated_at
  BEFORE UPDATE ON public.vendor_applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.stall_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stall_id text NOT NULL UNIQUE REFERENCES public.stalls(id),
  vendor_application_id uuid NOT NULL REFERENCES public.vendor_applications(id),
  load_in_slot text,
  advance_paid_paise integer NOT NULL DEFAULT 0 CHECK (advance_paid_paise >= 0),
  balance_paid_paise integer NOT NULL DEFAULT 0 CHECK (balance_paid_paise >= 0),
  status text NOT NULL DEFAULT 'allocated' CHECK (status IN ('allocated', 'deposit_paid', 'settled', 'handed_over', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_stall_allocations_updated_at
  BEFORE UPDATE ON public.stall_allocations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.vendor_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stall_allocation_id uuid NOT NULL REFERENCES public.stall_allocations(id) ON DELETE CASCADE,
  staff_name text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'active', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_vendor_credentials_updated_at
  BEFORE UPDATE ON public.vendor_credentials
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Vendor deposits are tracked strictly as liabilities, never revenue
CREATE TABLE IF NOT EXISTS public.vendor_deposits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stall_allocation_id uuid NOT NULL UNIQUE REFERENCES public.stall_allocations(id) ON DELETE CASCADE,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  deposit_paise integer NOT NULL DEFAULT 100000 CHECK (deposit_paise >= 0),
  liability_status text NOT NULL DEFAULT 'pending' CHECK (liability_status IN ('pending', 'held_liability', 'refund_approved', 'refunded', 'forfeited')),
  damage_notes text,
  refunded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_vendor_deposits_updated_at
  BEFORE UPDATE ON public.vendor_deposits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
