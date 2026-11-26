-- Migration 000300: Edition, Feature Flags, Zones, Events, Sessions, Capacity & Passes

CREATE TABLE IF NOT EXISTS public.festival_editions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  subtitle text NOT NULL,
  city text NOT NULL,
  venue_name text,
  venue_address text,
  venue_confirmed boolean NOT NULL DEFAULT false,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  lifecycle_status text NOT NULL DEFAULT 'draft' CHECK (
    lifecycle_status IN (
      'draft',
      'interest_open',
      'registration_open',
      'paused',
      'sold_out',
      'postponed',
      'cancelled',
      'completed'
    )
  ),
  deadline_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_published boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS festival_editions_status_idx ON public.festival_editions (lifecycle_status, is_published);

CREATE TRIGGER trg_festival_editions_updated_at
  BEFORE UPDATE ON public.festival_editions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.feature_flags (
  key text PRIMARY KEY,
  enabled boolean NOT NULL DEFAULT false,
  description text NOT NULL,
  updated_reason text,
  updated_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_feature_flags_updated_at
  BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.zones (
  id text PRIMARY KEY,
  public_name text NOT NULL,
  public_name_hi text NOT NULL,
  internal_alias text NOT NULL,
  discipline text NOT NULL,
  discipline_hi text NOT NULL,
  accent text NOT NULL,
  story_role text NOT NULL,
  story_role_hi text NOT NULL,
  motif text NOT NULL,
  city_map_panel text NOT NULL,
  city_map_panel_hi text NOT NULL,
  permission_status text NOT NULL DEFAULT 'pending' CHECK (permission_status IN ('pending', 'cleared', 'restricted')),
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_zones_updated_at
  BEFORE UPDATE ON public.zones
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.venue_rooms (
  id text PRIMARY KEY,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  zone_id text REFERENCES public.zones(id),
  name text NOT NULL,
  name_hi text NOT NULL,
  planned_capacity integer NOT NULL CHECK (planned_capacity > 0),
  is_confirmed boolean NOT NULL DEFAULT false,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS venue_rooms_edition_idx ON public.venue_rooms (edition_id, zone_id);

CREATE TRIGGER trg_venue_rooms_updated_at
  BEFORE UPDATE ON public.venue_rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.events (
  id text PRIMARY KEY,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  zone_id text NOT NULL REFERENCES public.zones(id),
  title text NOT NULL,
  title_hi text NOT NULL,
  summary text NOT NULL,
  summary_hi text NOT NULL,
  booking_unit text NOT NULL CHECK (booking_unit IN ('team', 'person', 'act', 'seat', 'audience')),
  team_min_size integer NOT NULL DEFAULT 1 CHECK (team_min_size >= 1),
  team_max_size integer NOT NULL DEFAULT 1 CHECK (team_max_size >= team_min_size),
  reserve_allowed integer NOT NULL DEFAULT 0 CHECK (reserve_allowed >= 0),
  cap_total integer CHECK (cap_total IS NULL OR cap_total > 0),
  is_competitive boolean NOT NULL DEFAULT true,
  is_common_activity boolean NOT NULL DEFAULT false,
  requires_both_days boolean NOT NULL DEFAULT false,
  requires_audition boolean NOT NULL DEFAULT false,
  requires_18_plus boolean NOT NULL DEFAULT false,
  permission_status text NOT NULL DEFAULT 'open' CHECK (permission_status IN ('open', 'hold', 'cleared', 'disabled')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'paused', 'closed', 'cancelled')),
  prize_pool_paise integer CHECK (prize_pool_paise IS NULL OR prize_pool_paise >= 0),
  prize_confirmed boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS events_edition_zone_idx ON public.events (edition_id, zone_id, status);
CREATE INDEX IF NOT EXISTS events_published_idx ON public.events (is_published, status);

CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.divisions (
  id text PRIMARY KEY,
  name text NOT NULL,
  name_hi text NOT NULL,
  min_viable_entries integer NOT NULL DEFAULT 6 CHECK (min_viable_entries >= 1),
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_divisions_updated_at
  BEFORE UPDATE ON public.divisions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.event_rules_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  version integer NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'published', 'archived')),
  rules_en text NOT NULL,
  rules_hi text NOT NULL,
  equipment_notes text,
  allowed_tools text,
  appeal_window_minutes integer NOT NULL DEFAULT 30 CHECK (appeal_window_minutes >= 0),
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (event_id, version)
);

CREATE INDEX IF NOT EXISTS event_rules_versions_event_idx ON public.event_rules_versions (event_id, status);

CREATE TRIGGER trg_event_rules_versions_updated_at
  BEFORE UPDATE ON public.event_rules_versions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.event_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text REFERENCES public.events(id) ON DELETE CASCADE,
  room_id text NOT NULL REFERENCES public.venue_rooms(id),
  title text NOT NULL,
  title_hi text NOT NULL,
  session_kind text NOT NULL CHECK (
    session_kind IN ('competition', 'heats', 'final', 'prejudging', 'inspection', 'practice', 'common', 'stage', 'break', 'operations', 'buffer')
  ),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  reporting_buffer_minutes integer NOT NULL DEFAULT 0 CHECK (reporting_buffer_minutes >= 0),
  movement_buffer_minutes integer NOT NULL DEFAULT 10 CHECK (movement_buffer_minutes >= 0),
  is_potential_final boolean NOT NULL DEFAULT false,
  is_online boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  CHECK (ends_at > starts_at)
);

CREATE INDEX IF NOT EXISTS event_sessions_edition_time_idx ON public.event_sessions (edition_id, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS event_sessions_event_idx ON public.event_sessions (event_id);
CREATE INDEX IF NOT EXISTS event_sessions_room_idx ON public.event_sessions (room_id);

CREATE TRIGGER trg_event_sessions_updated_at
  BEFORE UPDATE ON public.event_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.eligibility_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  allowed_divisions text[] NOT NULL,
  min_age integer,
  requires_18_plus boolean NOT NULL DEFAULT false,
  requires_guardian_if_minor boolean NOT NULL DEFAULT true,
  requires_faculty_escort_if_school boolean NOT NULL DEFAULT true,
  escort_ratio_max_minors integer NOT NULL DEFAULT 15 CHECK (escort_ratio_max_minors >= 1),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (event_id)
);

CREATE TRIGGER trg_eligibility_policies_updated_at
  BEFORE UPDATE ON public.eligibility_policies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.capacity_buckets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  bucket_type text NOT NULL CHECK (bucket_type IN ('day', 'room', 'competition', 'complimentary')),
  bucket_key text NOT NULL,
  target_date date,
  event_id text REFERENCES public.events(id) ON DELETE CASCADE,
  room_id text REFERENCES public.venue_rooms(id) ON DELETE CASCADE,
  total_capacity integer NOT NULL CHECK (total_capacity >= 0),
  committed_count integer NOT NULL DEFAULT 0 CHECK (committed_count >= 0),
  sponsor_subcap integer CHECK (sponsor_subcap IS NULL OR sponsor_subcap >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, bucket_type, bucket_key),
  CHECK (total_capacity >= committed_count)
);

CREATE INDEX IF NOT EXISTS capacity_buckets_edition_type_idx ON public.capacity_buckets (edition_id, bucket_type, target_date);
CREATE INDEX IF NOT EXISTS capacity_buckets_event_idx ON public.capacity_buckets (event_id);

CREATE TRIGGER trg_capacity_buckets_updated_at
  BEFORE UPDATE ON public.capacity_buckets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.pass_types (
  id text PRIMARY KEY,
  public_name text NOT NULL,
  public_name_hi text NOT NULL,
  internal_alias text NOT NULL,
  validity_days integer NOT NULL CHECK (validity_days IN (1, 2)),
  competitive_choices integer NOT NULL CHECK (competitive_choices >= 0 AND competitive_choices <= 2),
  summary text NOT NULL,
  summary_hi text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_pass_types_updated_at
  BEFORE UPDATE ON public.pass_types
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.pass_price_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  pass_type_id text NOT NULL REFERENCES public.pass_types(id) ON DELETE CASCADE,
  version integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
  public_price_paise integer NOT NULL CHECK (public_price_paise >= 0),
  institution_price_paise integer NOT NULL CHECK (institution_price_paise >= 0),
  institution_min_members integer NOT NULL DEFAULT 5 CHECK (institution_min_members >= 1),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'published', 'archived')),
  effective_from timestamptz,
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, pass_type_id, version)
);

CREATE INDEX IF NOT EXISTS pass_price_versions_lookup_idx ON public.pass_price_versions (edition_id, pass_type_id, status);

CREATE TRIGGER trg_pass_price_versions_updated_at
  BEFORE UPDATE ON public.pass_price_versions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.entitlement_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pass_type_id text NOT NULL REFERENCES public.pass_types(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  entitlement_mode text NOT NULL CHECK (entitlement_mode IN ('included', 'common_reserved', 'competitive_choice')),
  consumes_choice_count integer NOT NULL DEFAULT 0 CHECK (consumes_choice_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (pass_type_id, event_id)
);

CREATE TRIGGER trg_entitlement_rules_updated_at
  BEFORE UPDATE ON public.entitlement_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.compatibility_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_a_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  event_b_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  is_compatible boolean NOT NULL,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  CHECK (event_a_id < event_b_id),
  UNIQUE (edition_id, event_a_id, event_b_id)
);

CREATE TRIGGER trg_compatibility_rules_updated_at
  BEFORE UPDATE ON public.compatibility_rules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
