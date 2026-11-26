-- Migration 000200: Identity, RBAC, Institutions, Consents, Escorts & Security Helpers

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  phone text,
  preferred_locale text NOT NULL DEFAULT 'en' CHECK (preferred_locale IN ('en', 'hi')),
  account_types text[] NOT NULL DEFAULT '{}'::text[],
  marketing_opt_in boolean NOT NULL DEFAULT false,
  transactional_consent_at timestamptz,
  onboarding_completed_at timestamptz,
  data_export_requested_at timestamptz,
  deletion_requested_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid
);

CREATE INDEX IF NOT EXISTS profiles_email_idx ON public.profiles (email);
CREATE INDEX IF NOT EXISTS profiles_deleted_idx ON public.profiles (deleted_at);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.role_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  reason text NOT NULL,
  granted_by uuid REFERENCES public.profiles(id),
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by uuid REFERENCES public.profiles(id),
  revoke_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS role_assignments_user_idx ON public.role_assignments (user_id);
CREATE INDEX IF NOT EXISTS role_assignments_role_idx ON public.role_assignments (role, revoked_at, expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS role_assignments_active_unique_idx
  ON public.role_assignments (user_id, role)
  WHERE revoked_at IS NULL;

CREATE TRIGGER trg_role_assignments_updated_at
  BEFORE UPDATE ON public.role_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.institutions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  institution_type text NOT NULL CHECK (institution_type IN ('school', 'college', 'training_institute', 'other')),
  city text NOT NULL DEFAULT 'Jodhpur',
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  verified_by uuid REFERENCES public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS institutions_status_idx ON public.institutions (verification_status);
CREATE INDEX IF NOT EXISTS institutions_type_idx ON public.institutions (institution_type);

CREATE TRIGGER trg_institutions_updated_at
  BEFORE UPDATE ON public.institutions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.institution_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role text NOT NULL CHECK (member_role IN ('student', 'captain', 'faculty_coordinator', 'escort')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'revoked')),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  UNIQUE (institution_id, profile_id)
);

CREATE INDEX IF NOT EXISTS institution_memberships_inst_idx ON public.institution_memberships (institution_id, status);
CREATE INDEX IF NOT EXISTS institution_memberships_profile_idx ON public.institution_memberships (profile_id, status);

CREATE TRIGGER trg_institution_memberships_updated_at
  BEFORE UPDATE ON public.institution_memberships
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.participant_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id),
  division text NOT NULL CHECK (division IN ('school', 'college', 'open')),
  class_or_course text,
  age_band text NOT NULL CHECK (age_band IN ('under_14', '14_17', '18_plus')),
  is_18_plus boolean NOT NULL DEFAULT false,
  accessibility_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS participant_profiles_inst_idx ON public.participant_profiles (institution_id);
CREATE INDEX IF NOT EXISTS participant_profiles_div_idx ON public.participant_profiles (division, is_18_plus);

CREATE TRIGGER trg_participant_profiles_updated_at
  BEFORE UPDATE ON public.participant_profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Restricted table: emergency contacts kept separate from general profile reads
CREATE TABLE IF NOT EXISTS public.participant_emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  contact_name text NOT NULL,
  relationship text NOT NULL,
  contact_phone text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE TRIGGER trg_participant_emergency_contacts_updated_at
  BEFORE UPDATE ON public.participant_emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Restricted table: guardian consents
CREATE TABLE IF NOT EXISTS public.guardian_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  institution_id uuid REFERENCES public.institutions(id),
  guardian_name text NOT NULL,
  guardian_phone text NOT NULL,
  guardian_email text,
  consent_doc_path text,
  consent_version integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected', 'revoked')),
  verified_by uuid REFERENCES public.profiles(id),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS guardian_consents_profile_idx ON public.guardian_consents (profile_id, status);
CREATE INDEX IF NOT EXISTS guardian_consents_inst_idx ON public.guardian_consents (institution_id);

CREATE TRIGGER trg_guardian_consents_updated_at
  BEFORE UPDATE ON public.guardian_consents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.faculty_escorts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  profile_id uuid REFERENCES public.profiles(id),
  full_name text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  is_adult_confirmed boolean NOT NULL DEFAULT true CHECK (is_adult_confirmed),
  status text NOT NULL DEFAULT 'nominated' CHECK (status IN ('nominated', 'verified', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX IF NOT EXISTS faculty_escorts_inst_idx ON public.faculty_escorts (institution_id, status);
CREATE INDEX IF NOT EXISTS faculty_escorts_profile_idx ON public.faculty_escorts (profile_id);

CREATE TRIGGER trg_faculty_escorts_updated_at
  BEFORE UPDATE ON public.faculty_escorts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SECURITY DEFINER RLS Helper Functions (fixed search_path)
CREATE OR REPLACE FUNCTION public.has_role(target_role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.role_assignments ra
    WHERE ra.user_id = auth.uid()
      AND ra.role = target_role
      AND ra.revoked_at IS NULL
      AND (ra.expires_at IS NULL OR ra.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(target_roles public.app_role[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.role_assignments ra
    WHERE ra.user_id = auth.uid()
      AND ra.role = ANY(target_roles)
      AND ra.revoked_at IS NULL
      AND (ra.expires_at IS NULL OR ra.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.role_assignments ra
    WHERE ra.user_id = auth.uid()
      AND ra.revoked_at IS NULL
      AND (ra.expires_at IS NULL OR ra.expires_at > now())
  );
$$;

CREATE OR REPLACE FUNCTION public.owns_profile(target_profile_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND auth.uid() = target_profile_id;
$$;

CREATE OR REPLACE FUNCTION public.in_institution(target_institution_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.institution_memberships im
    WHERE im.institution_id = target_institution_id
      AND im.profile_id = auth.uid()
      AND im.status = 'active'
  );
$$;
