-- Migration 001600: Check-in Scan RPC, Judging Conflict Recusal, Standings, Story Live Mode & Retention

ALTER TABLE public.submissions
  ADD COLUMN IF NOT EXISTS readme_url text,
  ADD COLUMN IF NOT EXISTS slides_url text,
  ADD COLUMN IF NOT EXISTS is_day1_snapshot boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS desk_logged_offline boolean NOT NULL DEFAULT false;

ALTER TABLE public.results
  ADD COLUMN IF NOT EXISTS participant_display_name text,
  ADD COLUMN IF NOT EXISTS consent_published boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_delayed boolean NOT NULL DEFAULT false;

ALTER TABLE public.festival_editions
  ADD COLUMN IF NOT EXISTS emergency_notice text,
  ADD COLUMN IF NOT EXISTS emergency_notice_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_archive_mode boolean NOT NULL DEFAULT false;

ALTER TABLE public.story_panels
  ADD COLUMN IF NOT EXISTS day1_blank_beat boolean NOT NULL DEFAULT false;

-- Minimal-PII Check-in Validation & Capacity Stop RPC
CREATE OR REPLACE FUNCTION public.process_checkin_scan(
  p_token_hash text,
  p_scan_date date,
  p_event_kind text,
  p_room_id text,
  p_lane_code text,
  p_reason text,
  p_scanned_by uuid,
  p_is_offline_sync boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ticket public.tickets%ROWTYPE;
  v_pass public.pass_types%ROWTYPE;
  v_room public.venue_rooms%ROWTYPE;
  v_last_scan public.checkin_events%ROWTYPE;
  v_day_inside integer := 0;
  v_day_cap integer := 800;
  v_room_inside integer := 0;
  v_entitled boolean := true;
BEGIN
  SELECT * INTO v_ticket FROM public.tickets WHERE token_hash = p_token_hash FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'denial_reason', 'UNKNOWN_TOKEN', 'status', 'denied');
  END IF;

  IF v_ticket.status IN ('revoked', 'transferred', 'refunded') THEN
    INSERT INTO public.checkin_events (edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync)
    VALUES (v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, 'denied', 'TOKEN_' || upper(v_ticket.status), p_lane_code, p_scanned_by, p_is_offline_sync);
    RETURN jsonb_build_object(
      'ok', false,
      'denial_reason', 'TOKEN_' || upper(v_ticket.status),
      'ticket_code', v_ticket.ticket_code,
      'access_class', v_ticket.pass_type_id,
      'validity_dates', v_ticket.validity_dates,
      'status', v_ticket.status
    );
  END IF;

  IF NOT (p_scan_date = ANY(v_ticket.validity_dates)) THEN
    INSERT INTO public.checkin_events (edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync)
    VALUES (v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, 'denied', 'INVALID_DATE_FOR_PASS', p_lane_code, p_scanned_by, p_is_offline_sync);
    RETURN jsonb_build_object(
      'ok', false,
      'denial_reason', 'INVALID_DATE_FOR_PASS',
      'ticket_code', v_ticket.ticket_code,
      'access_class', v_ticket.pass_type_id,
      'validity_dates', v_ticket.validity_dates,
      'status', v_ticket.status
    );
  END IF;

  SELECT * INTO v_pass FROM public.pass_types WHERE id = v_ticket.pass_type_id;

  -- Check last scan state for duplicate entry / exit / supervised re-entry
  SELECT * INTO v_last_scan
  FROM public.checkin_events
  WHERE ticket_id = v_ticket.id AND scan_date = p_scan_date AND event_kind IN ('entry', 'exit', 're_entry')
  ORDER BY scanned_at DESC
  LIMIT 1;

  IF p_event_kind = 'entry' AND v_last_scan.id IS NOT NULL AND v_last_scan.event_kind IN ('entry', 're_entry') THEN
    INSERT INTO public.checkin_events (edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync)
    VALUES (v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, 'denied', 'ALREADY_INSIDE_DUPLICATE_SCAN', p_lane_code, p_scanned_by, p_is_offline_sync);
    RETURN jsonb_build_object(
      'ok', false,
      'denial_reason', 'ALREADY_INSIDE_DUPLICATE_SCAN',
      'ticket_code', v_ticket.ticket_code,
      'access_class', COALESCE(v_pass.public_name, v_ticket.pass_type_id),
      'validity_dates', v_ticket.validity_dates,
      'status', v_ticket.status
    );
  END IF;

  IF p_event_kind = 're_entry' AND COALESCE(trim(p_reason), '') = '' THEN
    RETURN jsonb_build_object('ok', false, 'denial_reason', 'REENTRY_REASON_REQUIRED', 'status', 'denied');
  END IF;

  -- Live day occupancy stop check on entry/re_entry
  IF p_event_kind IN ('entry', 're_entry') THEN
    SELECT COALESCE(total_capacity, 800) INTO v_day_cap
    FROM public.capacity_buckets
    WHERE edition_id = v_ticket.edition_id AND bucket_type = 'day' AND target_date = p_scan_date
    LIMIT 1;

    SELECT count(DISTINCT ticket_id)::integer INTO v_day_inside
    FROM public.checkin_events ce
    WHERE ce.edition_id = v_ticket.edition_id
      AND ce.scan_date = p_scan_date
      AND ce.event_kind IN ('entry', 're_entry')
      AND NOT EXISTS (
        SELECT 1 FROM public.checkin_events ex
        WHERE ex.ticket_id = ce.ticket_id
          AND ex.scan_date = ce.scan_date
          AND ex.event_kind = 'exit'
          AND ex.scanned_at > ce.scanned_at
      );

    IF v_day_inside >= v_day_cap THEN
      INSERT INTO public.checkin_events (edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync)
      VALUES (v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, 'denied', 'DAY_OCCUPANCY_STOP', p_lane_code, p_scanned_by, p_is_offline_sync);
      RETURN jsonb_build_object('ok', false, 'denial_reason', 'DAY_OCCUPANCY_STOP', 'status', 'denied');
    END IF;
  END IF;

  -- Optional room-level capacity stop
  IF p_room_id IS NOT NULL AND p_event_kind = 'room_entry' THEN
    SELECT * INTO v_room FROM public.venue_rooms WHERE id = p_room_id;
    IF FOUND AND v_room.max_occupancy > 0 THEN
      SELECT count(*)::integer INTO v_room_inside
      FROM public.checkin_events
      WHERE edition_id = v_ticket.edition_id AND room_id = p_room_id AND scan_date = p_scan_date AND event_kind = 'room_entry';

      IF v_room_inside >= v_room.max_occupancy THEN
        INSERT INTO public.checkin_events (edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync)
        VALUES (v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, 'denied', 'ROOM_OCCUPANCY_STOP', p_lane_code, p_scanned_by, p_is_offline_sync);
        RETURN jsonb_build_object('ok', false, 'denial_reason', 'ROOM_OCCUPANCY_STOP', 'status', 'denied');
      END IF;
    END IF;
  END IF;

  INSERT INTO public.checkin_events (
    edition_id, ticket_id, room_id, scan_date, event_kind, denial_reason, lane_code, scanned_by, is_offline_sync
  )
  VALUES (
    v_ticket.edition_id, v_ticket.id, p_room_id, p_scan_date, p_event_kind, p_reason, p_lane_code, p_scanned_by, p_is_offline_sync
  );

  UPDATE public.tickets SET status = 'active' WHERE id = v_ticket.id AND status = 'issued';

  RETURN jsonb_build_object(
    'ok', true,
    'ticket_code', v_ticket.ticket_code,
    'access_class', COALESCE(v_pass.public_name, v_ticket.pass_type_id),
    'validity_dates', v_ticket.validity_dates,
    'event_kind', p_event_kind,
    'status', 'checked_in'
  );
END;
$$;

-- Retention helper: deletes PII contact records from interest_registrations 30 days after festival reconciliation
CREATE OR REPLACE FUNCTION public.purge_expired_contact_exports()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_deleted integer := 0;
BEGIN
  DELETE FROM public.interest_registrations
  WHERE created_at < now() - interval '30 days'
    AND EXISTS (
      SELECT 1 FROM public.festival_editions fe
      WHERE fe.id = interest_registrations.edition_id AND fe.is_archive_mode = true
    );
  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- Public verified results view (enforces is_published AND signed_off_by IS NOT NULL AND consent_published AND public_results_enabled flag)
CREATE OR REPLACE VIEW public.public_results_view AS
SELECT
  r.id,
  r.edition_id,
  r.event_id,
  r.division_id,
  r.rank,
  r.final_score,
  COALESCE(r.participant_display_name, 'Verified Winner') AS participant_display_name,
  i.name AS institution_name,
  r.is_delayed,
  r.signed_off_at
FROM public.results r
LEFT JOIN public.institutions i ON i.id = r.institution_id
WHERE r.is_published = true
  AND r.signed_off_by IS NOT NULL
  AND r.consent_published = true
  AND EXISTS (
    SELECT 1 FROM public.feature_flags ff
    WHERE ff.key = 'public_results_enabled' AND ff.enabled = true
  );

GRANT SELECT ON public.public_results_view TO anon, authenticated;

-- RLS Policies for Competition Ops, Story Layer & Admin Governance
DROP POLICY IF EXISTS "public_read_story_panels" ON public.story_panels;
CREATE POLICY "public_read_story_panels" ON public.story_panels
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "staff_manage_story_panels" ON public.story_panels;
CREATE POLICY "staff_manage_story_panels" ON public.story_panels
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

DROP POLICY IF EXISTS "judge_assignments_scoped" ON public.judge_assignments;
CREATE POLICY "judge_assignments_scoped" ON public.judge_assignments
  FOR ALL TO authenticated
  USING (
    judge_profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  )
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]));

DROP POLICY IF EXISTS "conflict_declarations_scoped" ON public.conflict_declarations;
CREATE POLICY "conflict_declarations_scoped" ON public.conflict_declarations
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.judge_assignments ja
      WHERE ja.id = conflict_declarations.judge_assignment_id AND ja.judge_profile_id = auth.uid()
    )
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.judge_assignments ja
      WHERE ja.id = conflict_declarations.judge_assignment_id AND ja.judge_profile_id = auth.uid()
    )
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  );

DROP POLICY IF EXISTS "results_staff_or_published" ON public.results;
CREATE POLICY "results_staff_or_published" ON public.results
  FOR ALL TO authenticated
  USING (
    public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
    OR (
      is_published = true AND signed_off_by IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.feature_flags ff WHERE ff.key = 'public_results_enabled' AND ff.enabled = true
      )
    )
  )
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]));

DROP POLICY IF EXISTS "appeals_owner_or_lead" ON public.appeals;
CREATE POLICY "appeals_owner_or_lead" ON public.appeals
  FOR ALL TO authenticated
  USING (
    appellant_profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  )
  WITH CHECK (
    appellant_profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  );
