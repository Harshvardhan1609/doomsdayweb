-- Migration 001100: Auth onboarding columns, Postgres-backed rate limiter, and CSV export audit support

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_step integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS onboarding_draft jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS under_18_flagged boolean NOT NULL DEFAULT false;

-- Postgres-backed sliding-window rate limiter for login, OTP, and public forms
CREATE TABLE IF NOT EXISTS public.rate_limit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_key text NOT NULL,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL DEFAULT 1 CHECK (attempts >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_key, window_start)
);

CREATE INDEX IF NOT EXISTS rate_limit_events_window_idx
  ON public.rate_limit_events (window_start);

ALTER TABLE public.rate_limit_events ENABLE ROW LEVEL SECURITY;

DROP TRIGGER IF EXISTS trg_rate_limit_events_updated_at ON public.rate_limit_events;
CREATE TRIGGER trg_rate_limit_events_updated_at
  BEFORE UPDATE ON public.rate_limit_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_bucket_key text,
  p_max_attempts integer,
  p_window_seconds integer
)
RETURNS TABLE (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_epoch bigint;
  v_bucket_epoch bigint;
  v_window_start timestamptz;
  v_reset_at timestamptz;
  v_attempts integer;
BEGIN
  IF p_max_attempts < 1 OR p_window_seconds < 1 THEN
    RAISE EXCEPTION 'Invalid rate limit parameters';
  END IF;

  v_epoch := floor(extract(epoch FROM now()))::bigint;
  v_bucket_epoch := (v_epoch / p_window_seconds) * p_window_seconds;
  v_window_start := to_timestamp(v_bucket_epoch);
  v_reset_at := to_timestamp(v_bucket_epoch + p_window_seconds);

  INSERT INTO public.rate_limit_events (bucket_key, window_start, attempts)
  VALUES (p_bucket_key, v_window_start, 1)
  ON CONFLICT (bucket_key, window_start)
  DO UPDATE SET
    attempts = public.rate_limit_events.attempts + 1,
    updated_at = now()
  RETURNING public.rate_limit_events.attempts INTO v_attempts;

  RETURN QUERY
  SELECT
    (v_attempts <= p_max_attempts) AS allowed,
    GREATEST(0, p_max_attempts - v_attempts) AS remaining,
    v_reset_at AS reset_at;
END;
$$;

-- Helper to ensure a profile row exists for authenticated users
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, created_by)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, NEW.id::text || '@pending.local'),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
    NEW.id
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'auth' AND table_name = 'users'
  ) THEN
    DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
    CREATE TRIGGER on_auth_user_created_profile
      AFTER INSERT ON auth.users
      FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
  END IF;
END
$$;

-- Allow authenticated users to search/insert institutions cleanly and log CSV exports via staff actions
CREATE POLICY "audit_log_staff_export_insert" ON public.audit_log
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff());
