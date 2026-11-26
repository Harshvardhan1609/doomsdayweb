-- Migration 000400: Delegations, Registration, Status Transition Table & Capacity Floor Guard

CREATE TABLE IF NOT EXISTS public.delegations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  captain_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  faculty_escort_id uuid REFERENCES public.faculty_escorts(id),
  delegation_code text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'verified', 'locked', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS delegations_edition_inst_idx ON public.delegations (edition_id, institution_id, status);
CREATE INDEX IF NOT EXISTS delegations_captain_idx ON public.delegations (captain_profile_id);

CREATE TRIGGER trg_delegations_updated_at
  BEFORE UPDATE ON public.delegations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- A person can only count once toward a delegation's minimum-five per edition
CREATE TABLE IF NOT EXISTS public.delegation_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delegation_id uuid NOT NULL REFERENCES public.delegations(id) ON DELETE CASCADE,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  intended_pass_type_id text REFERENCES public.pass_types(id),
  member_status text NOT NULL DEFAULT 'invited' CHECK (member_status IN ('invited', 'accepted', 'verified', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, profile_id)
);

CREATE INDEX IF NOT EXISTS delegation_members_delegation_idx ON public.delegation_members (delegation_id, member_status);
CREATE INDEX IF NOT EXISTS delegation_members_profile_idx ON public.delegation_members (profile_id);

CREATE TRIGGER trg_delegation_members_updated_at
  BEFORE UPDATE ON public.delegation_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.is_captain_of(target_delegation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.delegations d
    WHERE d.id = target_delegation_id
      AND d.captain_profile_id = auth.uid()
  );
$$;

CREATE TABLE IF NOT EXISTS public.interest_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  applicant_role text NOT NULL CHECK (applicant_role IN ('visitor', 'student', 'captain', 'faculty', 'vendor', 'sponsor')),
  institution_name text,
  categories_of_interest text[] NOT NULL DEFAULT '{}'::text[],
  preferred_dates date[] NOT NULL DEFAULT '{}'::date[],
  transactional_consent boolean NOT NULL CHECK (transactional_consent = true),
  marketing_opt_in boolean NOT NULL DEFAULT false,
  source_locale text NOT NULL DEFAULT 'en' CHECK (source_locale IN ('en', 'hi')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, email)
);

CREATE INDEX IF NOT EXISTS interest_registrations_edition_role_idx
  ON public.interest_registrations (edition_id, applicant_role, created_at DESC);

CREATE TRIGGER trg_interest_registrations_updated_at
  BEFORE UPDATE ON public.interest_registrations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- State transition table enforced at DB level via trigger
CREATE TABLE IF NOT EXISTS public.status_transitions (
  entity_type text NOT NULL,
  from_status text NOT NULL,
  to_status text NOT NULL,
  PRIMARY KEY (entity_type, from_status, to_status)
);

INSERT INTO public.status_transitions (entity_type, from_status, to_status) VALUES
  ('application', 'draft', 'submitted'),
  ('application', 'draft', 'cancelled'),
  ('application', 'submitted', 'eligibility_review'),
  ('application', 'submitted', 'changes_requested'),
  ('application', 'submitted', 'cancelled'),
  ('application', 'eligibility_review', 'changes_requested'),
  ('application', 'eligibility_review', 'approved'),
  ('application', 'eligibility_review', 'waitlisted'),
  ('application', 'eligibility_review', 'declined'),
  ('application', 'eligibility_review', 'cancelled'),
  ('application', 'changes_requested', 'submitted'),
  ('application', 'changes_requested', 'eligibility_review'),
  ('application', 'changes_requested', 'cancelled'),
  ('application', 'approved', 'held'),
  ('application', 'approved', 'waitlisted'),
  ('application', 'approved', 'cancelled'),
  ('application', 'waitlisted', 'held'),
  ('application', 'waitlisted', 'approved'),
  ('application', 'waitlisted', 'expired'),
  ('application', 'waitlisted', 'cancelled'),
  ('application', 'held', 'payment_pending'),
  ('application', 'held', 'expired'),
  ('application', 'held', 'cancelled'),
  ('application', 'payment_pending', 'confirmed'),
  ('application', 'payment_pending', 'held'),
  ('application', 'payment_pending', 'expired'),
  ('application', 'payment_pending', 'cancelled'),
  ('application', 'confirmed', 'refund_pending'),
  ('application', 'confirmed', 'cancelled'),
  ('application', 'refund_pending', 'refunded')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  applicant_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  delegation_id uuid REFERENCES public.delegations(id),
  pass_type_id text NOT NULL REFERENCES public.pass_types(id),
  chosen_dates date[] NOT NULL DEFAULT '{}'::date[],
  status text NOT NULL DEFAULT 'draft' CHECK (
    status IN (
      'draft',
      'submitted',
      'eligibility_review',
      'changes_requested',
      'approved',
      'waitlisted',
      'declined',
      'held',
      'payment_pending',
      'confirmed',
      'expired',
      'cancelled',
      'refund_pending',
      'refunded'
    )
  ),
  review_notes text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS applications_edition_status_idx ON public.applications (edition_id, status);
CREATE INDEX IF NOT EXISTS applications_profile_idx ON public.applications (applicant_profile_id, status);
CREATE INDEX IF NOT EXISTS applications_delegation_idx ON public.applications (delegation_id);

CREATE TRIGGER trg_applications_updated_at
  BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_application_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.status_transitions st
      WHERE st.entity_type = 'application'
        AND st.from_status = OLD.status
        AND st.to_status = NEW.status
    ) THEN
      RAISE EXCEPTION 'Illegal application status transition from % to %', OLD.status, NEW.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_status_transition ON public.applications;
CREATE TRIGGER trg_applications_status_transition
  BEFORE UPDATE OF status ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_application_status_transition();

CREATE TABLE IF NOT EXISTS public.team_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  division_id text REFERENCES public.divisions(id),
  delegation_id uuid REFERENCES public.delegations(id),
  application_id uuid REFERENCES public.applications(id) ON DELETE SET NULL,
  team_name text NOT NULL,
  selected_course text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'qualified', 'confirmed', 'waitlisted', 'withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS team_entries_event_status_idx ON public.team_entries (event_id, status);
CREATE INDEX IF NOT EXISTS team_entries_delegation_idx ON public.team_entries (delegation_id);

CREATE TRIGGER trg_team_entries_updated_at
  BEFORE UPDATE ON public.team_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- One team membership per event per person
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_entry_id uuid NOT NULL REFERENCES public.team_entries(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_in_team text NOT NULL DEFAULT 'player' CHECK (role_in_team IN ('captain', 'player', 'reserve')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (event_id, profile_id)
);

CREATE INDEX IF NOT EXISTS team_members_team_idx ON public.team_members (team_entry_id);
CREATE INDEX IF NOT EXISTS team_members_profile_idx ON public.team_members (profile_id);

CREATE TRIGGER trg_team_members_updated_at
  BEFORE UPDATE ON public.team_members
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.auditions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  application_id uuid REFERENCES public.applications(id) ON DELETE CASCADE,
  team_entry_id uuid REFERENCES public.team_entries(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  media_path text NOT NULL,
  track_rights_confirmed boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'shortlisted', 'waitlisted', 'declined')),
  reviewer_notes text,
  reviewed_by uuid REFERENCES public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS auditions_event_status_idx ON public.auditions (event_id, status);
CREATE INDEX IF NOT EXISTS auditions_profile_idx ON public.auditions (profile_id);

CREATE TRIGGER trg_auditions_updated_at
  BEFORE UPDATE ON public.auditions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.qualification_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  team_entry_id uuid REFERENCES public.team_entries(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  stage text NOT NULL,
  qualified boolean NOT NULL,
  decided_by uuid REFERENCES public.profiles(id),
  decided_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS qualification_results_event_idx ON public.qualification_results (event_id, stage, qualified);

CREATE TRIGGER trg_qualification_results_updated_at
  BEFORE UPDATE ON public.qualification_results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  status text NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'confirmed', 'expired', 'released', 'cancelled')),
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS reservations_status_expiry_idx ON public.reservations (status, expires_at);
CREATE INDEX IF NOT EXISTS reservations_app_idx ON public.reservations (application_id);

CREATE TRIGGER trg_reservations_updated_at
  BEFORE UPDATE ON public.reservations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.reservation_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reservation_id uuid NOT NULL REFERENCES public.reservations(id) ON DELETE CASCADE,
  capacity_bucket_id uuid NOT NULL REFERENCES public.capacity_buckets(id),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS reservation_items_bucket_idx ON public.reservation_items (capacity_bucket_id);
CREATE INDEX IF NOT EXISTS reservation_items_res_idx ON public.reservation_items (reservation_id);

CREATE TRIGGER trg_reservation_items_updated_at
  BEFORE UPDATE ON public.reservation_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.waitlist_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text REFERENCES public.events(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  position_rank integer NOT NULL CHECK (position_rank > 0),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'notified', 'converted', 'expired', 'withdrawn')),
  offer_expires_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS waitlist_entries_event_status_idx ON public.waitlist_entries (event_id, status, position_rank);

CREATE TRIGGER trg_waitlist_entries_updated_at
  BEFORE UPDATE ON public.waitlist_entries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Capacity floor trigger: capacity can never be lowered below committed (paid + unexpired held)
CREATE OR REPLACE FUNCTION public.enforce_capacity_floor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  v_active_reserved integer := 0;
BEGIN
  SELECT COALESCE(SUM(ri.quantity), 0)::integer
  INTO v_active_reserved
  FROM public.reservation_items ri
  JOIN public.reservations r ON r.id = ri.reservation_id
  WHERE ri.capacity_bucket_id = NEW.id
    AND (
      r.status = 'confirmed'
      OR (r.status = 'held' AND r.expires_at > now())
    );

  IF NEW.total_capacity < GREATEST(NEW.committed_count, v_active_reserved) THEN
    RAISE EXCEPTION 'Capacity % cannot be set below committed count % (active reservations: %)',
      NEW.total_capacity, NEW.committed_count, v_active_reserved;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_capacity_buckets_floor ON public.capacity_buckets;
CREATE TRIGGER trg_capacity_buckets_floor
  BEFORE UPDATE OF total_capacity ON public.capacity_buckets
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_capacity_floor();
