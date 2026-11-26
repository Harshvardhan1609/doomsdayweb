-- Migration 001500: Doom Army Operations, 24-Bay Marketplace Liability Engine & Sponsors Public Views

-- 1. Volunteer Intake & Shift Guardrails
ALTER TABLE public.volunteer_applications
  ADD COLUMN IF NOT EXISTS skills text,
  ADD COLUMN IF NOT EXISTS experience text,
  ADD COLUMN IF NOT EXISTS email_received_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_notes text,
  ADD COLUMN IF NOT EXISTS call_scheduled_at timestamptz,
  ADD COLUMN IF NOT EXISTS accepted_by_volunteer_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS volunteer_apps_edition_phone_idx
  ON public.volunteer_applications (edition_id, phone);

CREATE TABLE IF NOT EXISTS public.volunteer_emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  volunteer_application_id uuid NOT NULL UNIQUE REFERENCES public.volunteer_applications(id) ON DELETE CASCADE,
  contact_name text NOT NULL,
  relationship text NOT NULL,
  contact_phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_volunteer_emergency_contacts_updated_at
  BEFORE UPDATE ON public.volunteer_emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.volunteer_emergency_contacts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "volunteer_emergency_contacts_restricted" ON public.volunteer_emergency_contacts;
CREATE POLICY "volunteer_emergency_contacts_restricted" ON public.volunteer_emergency_contacts
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.volunteer_applications va
      WHERE va.id = volunteer_emergency_contacts.volunteer_application_id
        AND (
          va.profile_id = auth.uid()
          OR public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[])
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.volunteer_applications va
      WHERE va.id = volunteer_emergency_contacts.volunteer_application_id
        AND va.status IN ('selected', 'reserve')
        AND (
          va.profile_id = auth.uid()
          OR public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[])
        )
    )
  );

ALTER TABLE public.shift_assignments
  ADD COLUMN IF NOT EXISTS override_reason text;

ALTER TABLE public.volunteer_attendance
  ADD COLUMN IF NOT EXISTS training_12dec boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS drill_18dec boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS rehearsal_23dec boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS handover_notes text;

CREATE OR REPLACE FUNCTION public.enforce_volunteer_shift_assignment()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_vol public.volunteer_applications%ROWTYPE;
  v_post public.volunteer_posts%ROWTYPE;
  v_shift public.shifts%ROWTYPE;
  v_other_count integer := 0;
BEGIN
  SELECT * INTO v_vol FROM public.volunteer_applications WHERE id = NEW.volunteer_application_id;
  SELECT * INTO v_post FROM public.volunteer_posts WHERE id = NEW.post_id;
  SELECT * INTO v_shift FROM public.shifts WHERE id = NEW.shift_id;

  IF v_post.requires_adult AND NOT v_vol.is_18_plus THEN
    RAISE EXCEPTION 'ADULT_ONLY_POST: Post % requires a verified 18+ adult volunteer.', NEW.post_id;
  END IF;

  IF NEW.status <> 'cancelled' THEN
    SELECT count(*)::integer INTO v_other_count
    FROM public.shift_assignments sa
    JOIN public.shifts s ON s.id = sa.shift_id
    WHERE sa.volunteer_application_id = NEW.volunteer_application_id
      AND s.shift_date = v_shift.shift_date
      AND sa.id IS DISTINCT FROM NEW.id
      AND sa.status <> 'cancelled';

    IF v_other_count > 0 AND COALESCE(trim(NEW.override_reason), '') = '' THEN
      RAISE EXCEPTION 'ONE_SHIFT_PER_DAY: Volunteer already assigned on %; provide override_reason to assign double shift.', v_shift.shift_date;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_volunteer_shift_assignment ON public.shift_assignments;
CREATE TRIGGER trg_enforce_volunteer_shift_assignment
  BEFORE INSERT OR UPDATE ON public.shift_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_volunteer_shift_assignment();

-- Public non-PII certificate verification view
CREATE OR REPLACE VIEW public.public_certificate_verify_view AS
SELECT
  c.verification_code,
  COALESCE(p.full_name, 'Verified Recipient') AS recipient_name,
  c.certificate_type,
  c.event_id,
  c.status,
  c.issued_at,
  c.revoked_at,
  c.revoke_reason
FROM public.certificates c
LEFT JOIN public.profiles p ON p.id = c.profile_id;

GRANT SELECT ON public.public_certificate_verify_view TO anon, authenticated;

-- 2. Marketplace & 24-Bay Sponsor Protection
ALTER TABLE public.vendor_applications
  ADD COLUMN IF NOT EXISTS staff_names text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS accessibility_needs text,
  ADD COLUMN IF NOT EXISTS load_in_notes text,
  ADD COLUMN IF NOT EXISTS prohibited_goods_accepted boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS decline_reason text,
  ADD COLUMN IF NOT EXISTS sponsor_id uuid REFERENCES public.sponsors(id);

ALTER TABLE public.stall_allocations
  ADD COLUMN IF NOT EXISTS sponsor_agreement_id uuid REFERENCES public.sponsorship_agreements(id),
  ADD COLUMN IF NOT EXISTS handover_slot text;

CREATE OR REPLACE FUNCTION public.prevent_sponsor_bay_sale()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_stall public.stalls%ROWTYPE;
BEGIN
  SELECT * INTO v_stall FROM public.stalls WHERE id = NEW.stall_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'INVALID_STALL: Stall % not found.', NEW.stall_id;
  END IF;

  IF (v_stall.stall_type = 'sponsor_bay' OR v_stall.is_paid_inventory = false)
     AND NEW.sponsor_agreement_id IS NULL THEN
    RAISE EXCEPTION 'SPONSOR_BAY_PROTECTED: Sponsor bay % cannot be sold as commercial vendor inventory.', v_stall.stall_code;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_sponsor_bay_sale ON public.stall_allocations;
CREATE TRIGGER trg_prevent_sponsor_bay_sale
  BEFORE INSERT OR UPDATE ON public.stall_allocations
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_sponsor_bay_sale();

CREATE OR REPLACE VIEW public.public_marketplace_view AS
SELECT
  va.id,
  va.edition_id,
  va.business_name,
  va.stall_type,
  va.products_summary,
  s.stall_code,
  s.size_label
FROM public.vendor_applications va
JOIN public.stall_allocations sa ON sa.vendor_application_id = va.id AND sa.status <> 'cancelled'
JOIN public.stalls s ON s.id = sa.stall_id
WHERE va.is_published = true
  AND va.status IN ('approved', 'allocated');

GRANT SELECT ON public.public_marketplace_view TO anon, authenticated;

-- 3. Sponsors Extensions & Strict Public Wall View (no contract, money, owner, or private assets exposed)
ALTER TABLE public.sponsors
  ADD COLUMN IF NOT EXISTS benefits_summary text,
  ADD COLUMN IF NOT EXISTS activation_bays text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS rights_evidence text,
  ADD COLUMN IF NOT EXISTS published_approved_by uuid REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS hero_placement_agreed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS light_logo_url text,
  ADD COLUMN IF NOT EXISTS dark_logo_url text;

CREATE OR REPLACE VIEW public.public_sponsors_view AS
SELECT
  s.id,
  s.edition_id,
  s.display_name,
  s.tier,
  s.approved_zone_id,
  s.website_url,
  s.alt_text,
  s.display_order,
  s.hero_placement_agreed,
  s.light_logo_url,
  s.dark_logo_url
FROM public.sponsors s
WHERE s.status = 'published'
  AND s.is_published = true
  AND (s.visibility_starts_at IS NULL OR s.visibility_starts_at <= now())
  AND (s.visibility_ends_at IS NULL OR s.visibility_ends_at >= now());

GRANT SELECT ON public.public_sponsors_view TO anon, authenticated;

-- Complete RLS policies for operational tables enabled in 000900
DROP POLICY IF EXISTS "public_read_stalls" ON public.stalls;
CREATE POLICY "public_read_stalls" ON public.stalls
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "staff_manage_stalls" ON public.stalls;
CREATE POLICY "staff_manage_stalls" ON public.stalls
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]));

DROP POLICY IF EXISTS "stall_allocations_scoped" ON public.stall_allocations;
CREATE POLICY "stall_allocations_scoped" ON public.stall_allocations
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.vendor_applications va WHERE va.id = stall_allocations.vendor_application_id AND va.applicant_profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[])
  )
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]));

DROP POLICY IF EXISTS "vendor_deposits_finance_only" ON public.vendor_deposits;
CREATE POLICY "vendor_deposits_finance_only" ON public.vendor_deposits
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]));

DROP POLICY IF EXISTS "sponsor_assets_and_agreements_staff_only" ON public.sponsor_assets;
CREATE POLICY "sponsor_assets_and_agreements_staff_only" ON public.sponsor_assets
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager']::public.app_role[]));

DROP POLICY IF EXISTS "sponsorship_agreements_staff_only" ON public.sponsorship_agreements;
CREATE POLICY "sponsorship_agreements_staff_only" ON public.sponsorship_agreements
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[]));

DROP POLICY IF EXISTS "volunteer_shift_ops_scoped" ON public.shift_assignments;
CREATE POLICY "volunteer_shift_ops_scoped" ON public.shift_assignments
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.volunteer_applications va WHERE va.id = shift_assignments.volunteer_application_id AND va.profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[])
  )
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','volunteer_lead']::public.app_role[]));
