-- Migration 000600: Competition, Rubrics, Judging, Results, Institutional Points, Certificates & Story

CREATE TABLE IF NOT EXISTS public.submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  team_entry_id uuid REFERENCES public.team_entries(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  title text NOT NULL,
  artifact_url text,
  artifact_path text,
  ai_tool_disclosure text,
  attribution_notes text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'locked', 'disqualified')),
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS submissions_event_status_idx ON public.submissions (event_id, status);
CREATE INDEX IF NOT EXISTS submissions_team_idx ON public.submissions (team_entry_id);

CREATE TRIGGER trg_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.rubric_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  version integer NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'published', 'archived')),
  max_total_score integer NOT NULL DEFAULT 100 CHECK (max_total_score > 0),
  tie_breaker_notes text,
  approved_by uuid REFERENCES public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (event_id, version)
);

CREATE TRIGGER trg_rubric_versions_updated_at
  BEFORE UPDATE ON public.rubric_versions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.rubric_criteria (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rubric_version_id uuid NOT NULL REFERENCES public.rubric_versions(id) ON DELETE CASCADE,
  criterion_key text NOT NULL,
  label text NOT NULL,
  label_hi text NOT NULL,
  weight_points integer NOT NULL CHECK (weight_points > 0),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (rubric_version_id, criterion_key)
);

CREATE TRIGGER trg_rubric_criteria_updated_at
  BEFORE UPDATE ON public.rubric_criteria
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.judge_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  judge_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  panel_label text NOT NULL DEFAULT 'Panel A',
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'recused', 'removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, event_id, judge_profile_id)
);

CREATE TRIGGER trg_judge_assignments_updated_at
  BEFORE UPDATE ON public.judge_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.conflict_declarations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  judge_assignment_id uuid NOT NULL REFERENCES public.judge_assignments(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id),
  team_entry_id uuid REFERENCES public.team_entries(id),
  has_conflict boolean NOT NULL DEFAULT false,
  declaration_notes text,
  declared_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_conflict_declarations_updated_at
  BEFORE UPDATE ON public.conflict_declarations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.scorecards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  rubric_version_id uuid NOT NULL REFERENCES public.rubric_versions(id),
  judge_assignment_id uuid NOT NULL REFERENCES public.judge_assignments(id),
  team_entry_id uuid REFERENCES public.team_entries(id) ON DELETE CASCADE,
  participant_profile_id uuid REFERENCES public.profiles(id),
  total_score integer NOT NULL DEFAULT 0 CHECK (total_score >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'locked', 'voided')),
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS scorecards_event_idx ON public.scorecards (event_id, status);

CREATE TRIGGER trg_scorecards_updated_at
  BEFORE UPDATE ON public.scorecards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.score_values (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scorecard_id uuid NOT NULL REFERENCES public.scorecards(id) ON DELETE CASCADE,
  criterion_id uuid NOT NULL REFERENCES public.rubric_criteria(id),
  score integer NOT NULL CHECK (score >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (scorecard_id, criterion_id)
);

CREATE TRIGGER trg_score_values_updated_at
  BEFORE UPDATE ON public.score_values
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.appeals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  appellant_profile_id uuid NOT NULL REFERENCES public.profiles(id),
  team_entry_id uuid REFERENCES public.team_entries(id),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'under_review', 'upheld', 'dismissed')),
  resolution_notes text,
  resolved_by uuid REFERENCES public.profiles(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_appeals_updated_at
  BEFORE UPDATE ON public.appeals
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key text NOT NULL UNIQUE,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  division_id text NOT NULL REFERENCES public.divisions(id),
  team_entry_id uuid REFERENCES public.team_entries(id),
  profile_id uuid REFERENCES public.profiles(id),
  institution_id uuid REFERENCES public.institutions(id),
  rank integer NOT NULL CHECK (rank >= 1),
  final_score numeric(8,2),
  is_published boolean NOT NULL DEFAULT false,
  signed_off_by uuid REFERENCES public.profiles(id),
  signed_off_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS results_event_div_idx ON public.results (edition_id, event_id, division_id, is_published);

CREATE TRIGGER trg_results_updated_at
  BEFORE UPDATE ON public.results
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.institutional_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  division_id text NOT NULL REFERENCES public.divisions(id),
  event_id text NOT NULL REFERENCES public.events(id),
  result_id uuid NOT NULL REFERENCES public.results(id) ON DELETE CASCADE,
  rank integer NOT NULL CHECK (rank IN (1, 2, 3)),
  points integer NOT NULL CHECK (points IN (10, 6, 3)),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, institution_id, division_id, event_id)
);

CREATE TRIGGER trg_institutional_points_updated_at
  BEFORE UPDATE ON public.institutional_points
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  idempotency_key text NOT NULL UNIQUE,
  verification_code text NOT NULL UNIQUE,
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  event_id text REFERENCES public.events(id),
  certificate_type text NOT NULL CHECK (certificate_type IN ('participation', 'merit', 'winner', 'volunteer')),
  status text NOT NULL DEFAULT 'issued' CHECK (status IN ('issued', 'revoked')),
  issued_by uuid REFERENCES public.profiles(id),
  issued_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  revoke_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS certificates_profile_idx ON public.certificates (profile_id, status);

CREATE TRIGGER trg_certificates_updated_at
  BEFORE UPDATE ON public.certificates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Story layer strictly separate from judged competition results
CREATE TABLE IF NOT EXISTS public.story_panels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  zone_id text NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  panel_title text NOT NULL,
  panel_title_hi text NOT NULL,
  city_landmark text NOT NULL,
  city_landmark_hi text NOT NULL,
  restoration_status text NOT NULL DEFAULT 'fractured' CHECK (restoration_status IN ('fractured', 'in_progress', 'restored')),
  restored_at timestamptz,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (edition_id, zone_id)
);

CREATE TRIGGER trg_story_panels_updated_at
  BEFORE UPDATE ON public.story_panels
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
