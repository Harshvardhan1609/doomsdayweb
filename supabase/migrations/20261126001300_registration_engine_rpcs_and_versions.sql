-- Migration 001300: Registration Engine, Draft Versioning, Category Allocations & Hold/Waitlist RPCs

-- 1. Extend applications for versioned drafts, terms snapshots & idempotency
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS draft_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS terms_version integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz,
  ADD COLUMN IF NOT EXISTS division_id text REFERENCES public.divisions(id),
  ADD COLUMN IF NOT EXISTS selected_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS reserved_common_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS reserve_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS computed_total_paise integer NOT NULL DEFAULT 0 CHECK (computed_total_paise >= 0),
  ADD COLUMN IF NOT EXISTS missing_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS idempotency_key text;

CREATE UNIQUE INDEX IF NOT EXISTS applications_edition_idempotency_idx
  ON public.applications (edition_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

ALTER TABLE public.delegation_members
  ADD COLUMN IF NOT EXISTS selected_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS reserve_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS reserved_common_events text[] NOT NULL DEFAULT '{}'::text[],
  ADD COLUMN IF NOT EXISTS age_verified_18_plus boolean NOT NULL DEFAULT false;

-- 2. Application draft revision history (versioned draft edits)
CREATE TABLE IF NOT EXISTS public.application_draft_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  version integer NOT NULL,
  snapshot jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES public.profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (application_id, version)
);

CREATE INDEX IF NOT EXISTS app_draft_revisions_app_idx
  ON public.application_draft_revisions (application_id, version DESC);

ALTER TABLE public.application_draft_revisions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app_draft_revisions_owner_or_staff" ON public.application_draft_revisions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.applications a
      WHERE a.id = application_draft_revisions.application_id
        AND (
          public.owns_profile(a.applicant_profile_id)
          OR (a.delegation_id IS NOT NULL AND public.is_captain_of(a.delegation_id))
          OR public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[])
        )
    )
  );

-- 3. Active per-participant per-category uniqueness guard (held or confirmed)
CREATE TABLE IF NOT EXISTS public.participant_category_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event_id text NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  reservation_id uuid REFERENCES public.reservations(id) ON DELETE CASCADE,
  allocation_role text NOT NULL DEFAULT 'player' CHECK (allocation_role IN ('player', 'reserve', 'common')),
  status text NOT NULL DEFAULT 'held' CHECK (status IN ('held', 'confirmed', 'released', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS participant_category_active_uniq_idx
  ON public.participant_category_allocations (edition_id, profile_id, event_id)
  WHERE status IN ('held', 'confirmed');

CREATE INDEX IF NOT EXISTS participant_category_app_idx
  ON public.participant_category_allocations (application_id, status);

ALTER TABLE public.participant_category_allocations ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_participant_category_allocations_updated_at
  BEFORE UPDATE ON public.participant_category_allocations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "participant_cat_alloc_owner_or_staff" ON public.participant_category_allocations
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[])
  );

-- Record application draft revision automatically whenever draft_version bumps or on insert
CREATE OR REPLACE FUNCTION public.record_application_draft_revision()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.draft_version IS DISTINCT FROM OLD.draft_version THEN
    INSERT INTO public.application_draft_revisions (application_id, version, snapshot, created_by)
    VALUES (
      NEW.id,
      NEW.draft_version,
      jsonb_build_object(
        'pass_type_id', NEW.pass_type_id,
        'chosen_dates', NEW.chosen_dates,
        'division_id', NEW.division_id,
        'selected_events', NEW.selected_events,
        'reserve_events', NEW.reserve_events,
        'reserved_common_events', NEW.reserved_common_events,
        'status', NEW.status,
        'terms_version', NEW.terms_version
      ),
      COALESCE(NEW.created_by, NEW.applicant_profile_id)
    )
    ON CONFLICT (application_id, version) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_applications_draft_revision ON public.applications;
CREATE TRIGGER trg_applications_draft_revision
  AFTER INSERT OR UPDATE ON public.applications
  FOR EACH ROW
  EXECUTE FUNCTION public.record_application_draft_revision();

-- 4. Atomic Server-Side Inventory Hold & Eligibility Gate RPC
CREATE OR REPLACE FUNCTION public.create_hold(p_application_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_app public.applications%ROWTYPE;
  v_edition public.festival_editions%ROWTYPE;
  v_pass public.pass_types%ROWTYPE;
  v_unit_price integer := 0;
  v_is_inst_rate boolean := false;
  v_unique_delegates integer := 0;
  v_minor_count integer := 0;
  v_escort_count integer := 0;
  v_missing_consent integer := 0;
  v_esports_flag boolean := false;
  v_esports_underage integer := 0;
  v_member_count integer := 1;
  v_bucket_ids uuid[] := '{}'::uuid[];
  v_bucket RECORD;
  v_active_used integer := 0;
  v_need_qty integer := 1;
  v_waitlist_rank integer := 1;
  v_res_id uuid;
  v_expires_at timestamptz := now() + interval '24 hours';
  v_booking_close timestamptz;
  v_comp_count integer := 0;
  v_ev_id text;
  v_ev public.events%ROWTYPE;
BEGIN
  -- Lock application row first
  SELECT * INTO v_app
  FROM public.applications
  WHERE id = p_application_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'NOT_FOUND', 'error_message', 'Application not found.');
  END IF;

  IF v_app.status = 'held' THEN
    SELECT id, expires_at INTO v_res_id, v_expires_at
    FROM public.reservations
    WHERE application_id = p_application_id AND status = 'held' AND expires_at > now()
    ORDER BY created_at DESC LIMIT 1;

    IF v_res_id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'ok', true,
        'reservation_id', v_res_id,
        'expires_at', v_expires_at,
        'total_paise', v_app.computed_total_paise
      );
    END IF;
  END IF;

  SELECT * INTO v_edition FROM public.festival_editions WHERE id = v_app.edition_id;
  v_booking_close := COALESCE(
    (v_edition.deadline_config->>'booking_close')::timestamptz,
    '2026-12-18 23:59:59 Asia/Kolkata'::timestamptz
  );

  IF now() > v_booking_close THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'DEADLINE_PASSED', 'error_message', 'Category booking deadline has closed.');
  END IF;

  SELECT * INTO v_pass FROM public.pass_types WHERE id = v_app.pass_type_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_PASS', 'error_message', 'Invalid pass type.');
  END IF;

  -- Check dates validity (day pass = 1 date, two-day tiers = both dates)
  IF v_pass.validity_days = 1 AND COALESCE(array_length(v_app.chosen_dates, 1), 0) <> 1 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_DATES', 'error_message', 'Day Access requires exactly one chosen date.');
  END IF;
  IF v_pass.validity_days = 2 AND COALESCE(array_length(v_app.chosen_dates, 1), 0) <> 2 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'INVALID_DATES', 'error_message', 'Two-day passes require both festival dates.');
  END IF;

  -- Verify competitive choices vs pass limit (common activities excluded)
  v_comp_count := COALESCE(array_length(v_app.selected_events, 1), 0) + COALESCE(array_length(v_app.reserve_events, 1), 0);
  IF v_comp_count > v_pass.competitive_choices THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'CHOICE_LIMIT_EXCEEDED',
      'error_message', format('Pass allows %s competitive choice(s); %s selected.', v_pass.competitive_choices, v_comp_count)
    );
  END IF;

  -- Validate every selected/common event
  SELECT COALESCE(enabled, false) INTO v_esports_flag FROM public.feature_flags WHERE key = 'esports_sales_enabled';

  FOR v_ev_id IN SELECT unnest(v_app.selected_events || v_app.reserve_events || v_app.reserved_common_events)
  LOOP
    SELECT * INTO v_ev FROM public.events WHERE id = v_ev_id;
    IF FOUND THEN
      IF v_ev.requires_both_days AND v_pass.validity_days < 2 THEN
        RETURN jsonb_build_object('ok', false, 'error_code', 'BOTH_DAYS_REQUIRED', 'error_message', format('%s requires a pass valid on both days.', v_ev.title));
      END IF;
      IF v_ev.permission_status = 'hold' AND NOT v_esports_flag THEN
        RETURN jsonb_build_object('ok', false, 'error_code', 'ESPORTS_PERMISSION_HOLD', 'error_message', format('%s is currently on publisher permission hold.', v_ev.title));
      END IF;
    END IF;
  END LOOP;

  -- Check delegation constraints & headcount
  IF v_app.delegation_id IS NOT NULL THEN
    SELECT count(DISTINCT dm.profile_id)::integer INTO v_unique_delegates
    FROM public.delegation_members dm
    WHERE dm.delegation_id = v_app.delegation_id AND dm.member_status IN ('accepted', 'verified');

    v_member_count := GREATEST(v_unique_delegates, 1);

    IF v_unique_delegates < 5 AND v_pass.id <> 'day' THEN
      RETURN jsonb_build_object('ok', false, 'error_code', 'DELEGATION_MIN_FIVE', 'error_message', 'Institutional delegation pricing requires at least 5 unique verified students.');
    END IF;
    v_is_inst_rate := v_unique_delegates >= 5;

    -- Under-18 consent + 1:15 escort check across all delegation members
    SELECT count(*)::integer INTO v_missing_consent
    FROM public.delegation_members dm
    LEFT JOIN public.participant_profiles pp ON pp.profile_id = dm.profile_id
    WHERE dm.delegation_id = v_app.delegation_id
      AND dm.member_status IN ('accepted', 'verified')
      AND COALESCE(pp.is_18_plus, false) = false
      AND NOT EXISTS (
        SELECT 1 FROM public.guardian_consents gc
        WHERE gc.profile_id = dm.profile_id AND gc.status = 'verified'
      );

    SELECT count(*)::integer INTO v_minor_count
    FROM public.delegation_members dm
    LEFT JOIN public.participant_profiles pp ON pp.profile_id = dm.profile_id
    WHERE dm.delegation_id = v_app.delegation_id
      AND dm.member_status IN ('accepted', 'verified')
      AND COALESCE(pp.is_18_plus, false) = false;

    IF v_minor_count > 0 THEN
      SELECT count(*)::integer INTO v_escort_count
      FROM public.delegations d
      JOIN public.faculty_escorts fe ON fe.institution_id = d.institution_id
      WHERE d.id = v_app.delegation_id;

      IF v_escort_count * 15 < v_minor_count THEN
        RETURN jsonb_build_object('ok', false, 'error_code', 'ESCORT_RATIO_UNMET', 'error_message', 'School/minor delegations require at least 1 adult faculty escort per 15 minors.');
      END IF;
    END IF;
  ELSE
    -- Individual minor guardian consent check & 18+ esports check
    SELECT count(*)::integer INTO v_missing_consent
    FROM public.participant_profiles pp
    WHERE pp.profile_id = v_app.applicant_profile_id
      AND pp.is_18_plus = false
      AND NOT EXISTS (
        SELECT 1 FROM public.guardian_consents gc
        WHERE gc.profile_id = v_app.applicant_profile_id AND gc.status = 'verified'
      );
  END IF;

  IF v_missing_consent > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error_code', 'MISSING_CONSENT', 'error_message', 'Verified guardian consent is required for under-18 participants before reserving a seat.');
  END IF;

  -- Check 18+ for any esports category
  IF ('bgmi' = ANY(v_app.selected_events || v_app.reserve_events)) OR ('valorant' = ANY(v_app.selected_events || v_app.reserve_events)) THEN
    SELECT count(*)::integer INTO v_esports_underage
    FROM public.participant_profiles pp
    WHERE pp.profile_id = v_app.applicant_profile_id AND pp.is_18_plus = false;

    IF v_esports_underage > 0 THEN
      RETURN jsonb_build_object('ok', false, 'error_code', 'UNDERAGE_ESPORTS', 'error_message', 'Esports categories are restricted to verified 18+ participants.');
    END IF;
  END IF;

  -- Compute price strictly on the server from pass_price_versions
  SELECT CASE WHEN v_is_inst_rate THEN institution_price_paise ELSE public_price_paise END
  INTO v_unit_price
  FROM public.pass_price_versions
  WHERE edition_id = v_app.edition_id AND pass_type_id = v_app.pass_type_id
  ORDER BY (status = 'published') DESC, version DESC
  LIMIT 1;

  v_unit_price := COALESCE(v_unit_price, 0) * v_member_count;

  -- Collect deterministic sorted bucket IDs (day buckets + competition/common event buckets)
  SELECT array_agg(id ORDER BY id ASC) INTO v_bucket_ids
  FROM public.capacity_buckets cb
  WHERE cb.edition_id = v_app.edition_id
    AND (
      (cb.bucket_type = 'day' AND cb.target_date = ANY(v_app.chosen_dates))
      OR (cb.bucket_type = 'competition' AND cb.event_id = ANY(v_app.selected_events || v_app.reserve_events || v_app.reserved_common_events))
    );

  -- Lock all target capacity_buckets in deterministic ID order to eliminate deadlocks
  FOR v_bucket IN
    SELECT * FROM public.capacity_buckets
    WHERE id = ANY(COALESCE(v_bucket_ids, '{}'::uuid[]))
    ORDER BY id ASC
    FOR UPDATE
  LOOP
    v_need_qty := CASE WHEN v_bucket.bucket_type = 'day' THEN v_member_count ELSE 1 END;

    SELECT COALESCE(SUM(ri.quantity), 0)::integer INTO v_active_used
    FROM public.reservation_items ri
    JOIN public.reservations r ON r.id = ri.reservation_id
    WHERE ri.capacity_bucket_id = v_bucket.id
      AND (r.status = 'confirmed' OR (r.status = 'held' AND r.expires_at > now()));

    IF (v_active_used + v_need_qty) > v_bucket.total_capacity THEN
      -- Capacity exceeded: move application to waitlisted cleanly (all-or-nothing hold rollback semantics)
      IF v_app.status IN ('draft', 'submitted') THEN
        UPDATE public.applications SET status = 'eligibility_review' WHERE id = v_app.id;
      END IF;
      IF (SELECT status FROM public.applications WHERE id = v_app.id) IN ('eligibility_review', 'approved') THEN
        UPDATE public.applications SET status = 'waitlisted', computed_total_paise = v_unit_price WHERE id = v_app.id;
      END IF;

      SELECT COALESCE(MAX(position_rank), 0) + 1 INTO v_waitlist_rank
      FROM public.waitlist_entries
      WHERE edition_id = v_app.edition_id AND event_id IS NOT DISTINCT FROM v_bucket.event_id;

      INSERT INTO public.waitlist_entries (edition_id, event_id, application_id, profile_id, position_rank, status)
      VALUES (v_app.edition_id, v_bucket.event_id, v_app.id, v_app.applicant_profile_id, v_waitlist_rank, 'waiting');

      RETURN jsonb_build_object(
        'ok', false,
        'waitlisted', true,
        'waitlist_rank', v_waitlist_rank,
        'error_code', 'CAPACITY_FULL',
        'error_message', format('Bucket %s is full; application placed on waitlist at #%s.', v_bucket.bucket_key, v_waitlist_rank)
      );
    END IF;
  END LOOP;

  -- Advance application cleanly through legal transitions into held
  IF v_app.status = 'draft' THEN
    UPDATE public.applications SET status = 'submitted', submitted_at = COALESCE(submitted_at, now()) WHERE id = v_app.id;
  END IF;
  IF (SELECT status FROM public.applications WHERE id = v_app.id) IN ('submitted', 'changes_requested') THEN
    UPDATE public.applications SET status = 'eligibility_review' WHERE id = v_app.id;
  END IF;
  IF (SELECT status FROM public.applications WHERE id = v_app.id) IN ('eligibility_review', 'waitlisted') THEN
    UPDATE public.applications SET status = 'approved', reviewed_at = now() WHERE id = v_app.id;
  END IF;

  UPDATE public.applications
  SET status = 'held', computed_total_paise = v_unit_price
  WHERE id = v_app.id;

  INSERT INTO public.reservations (edition_id, application_id, profile_id, status, expires_at)
  VALUES (v_app.edition_id, v_app.id, v_app.applicant_profile_id, 'held', v_expires_at)
  RETURNING id INTO v_res_id;

  FOR v_bucket IN
    SELECT * FROM public.capacity_buckets WHERE id = ANY(COALESCE(v_bucket_ids, '{}'::uuid[])) ORDER BY id ASC
  LOOP
    v_need_qty := CASE WHEN v_bucket.bucket_type = 'day' THEN v_member_count ELSE 1 END;
    INSERT INTO public.reservation_items (reservation_id, capacity_bucket_id, quantity)
    VALUES (v_res_id, v_bucket.id, v_need_qty);

    UPDATE public.capacity_buckets
    SET committed_count = committed_count + v_need_qty
    WHERE id = v_bucket.id;
  END LOOP;

  -- Enforce per-participant category uniqueness cleanly
  FOR v_ev_id IN SELECT unnest(v_app.selected_events || v_app.reserve_events || v_app.reserved_common_events)
  LOOP
    INSERT INTO public.participant_category_allocations (edition_id, profile_id, event_id, application_id, reservation_id, status)
    VALUES (v_app.edition_id, v_app.applicant_profile_id, v_ev_id, v_app.id, v_res_id, 'held');
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'reservation_id', v_res_id,
    'expires_at', v_expires_at,
    'total_paise', v_unit_price
  );
END;
$$;

-- 5. Release expired holds & promote next waitlist entry cleanly
CREATE OR REPLACE FUNCTION public.release_expired_holds()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_res RECORD;
  v_item RECORD;
  v_wl RECORD;
  v_email text;
  v_released_count integer := 0;
BEGIN
  FOR v_res IN
    SELECT * FROM public.reservations
    WHERE status = 'held' AND expires_at <= now()
    FOR UPDATE
  LOOP
    UPDATE public.reservations SET status = 'expired', released_at = now() WHERE id = v_res.id;
    UPDATE public.applications SET status = 'expired' WHERE id = v_res.application_id AND status IN ('held', 'payment_pending');
    UPDATE public.participant_category_allocations SET status = 'expired' WHERE reservation_id = v_res.id AND status = 'held';

    FOR v_item IN
      SELECT * FROM public.reservation_items WHERE reservation_id = v_res.id
    LOOP
      UPDATE public.capacity_buckets
      SET committed_count = GREATEST(committed_count - v_item.quantity, 0)
      WHERE id = v_item.capacity_bucket_id;

      -- Notify first waiting waitlist entry for the freed event bucket (no auto-charge)
      SELECT wl.* INTO v_wl
      FROM public.waitlist_entries wl
      JOIN public.capacity_buckets cb ON cb.event_id = wl.event_id
      WHERE cb.id = v_item.capacity_bucket_id
        AND wl.status = 'waiting'
      ORDER BY wl.position_rank ASC, wl.created_at ASC
      LIMIT 1
      FOR UPDATE;

      IF FOUND THEN
        UPDATE public.waitlist_entries
        SET status = 'notified', offer_expires_at = now() + interval '24 hours'
        WHERE id = v_wl.id;

        SELECT email INTO v_email FROM public.profiles WHERE id = v_wl.profile_id;
        IF v_email IS NOT NULL THEN
          INSERT INTO public.message_outbox (
            edition_id, recipient_profile_id, recipient_email, template_key, payload, status
          ) VALUES (
            v_wl.edition_id,
            v_wl.profile_id,
            v_email,
            'waitlist_offer',
            jsonb_build_object('application_id', v_wl.application_id, 'offer_expires_at', now() + interval '24 hours'),
            'queued'
          );
        END IF;
      END IF;
    END LOOP;

    v_released_count := v_released_count + 1;
  END LOOP;

  RETURN v_released_count;
END;
$$;

-- Optional pg_cron schedule when extension is installed in Supabase staging/production
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('sinverse-release-expired-holds', '*/5 * * * *', 'SELECT public.release_expired_holds();');
  END IF;
EXCEPTION
  WHEN OTHERS THEN
    -- Ignore gracefully if pg_cron schema lacks privilege locally
    NULL;
END $$;
