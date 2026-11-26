-- Migration 001200: User itineraries, public content policies & CMS support

CREATE TABLE IF NOT EXISTS public.user_itineraries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  edition_id uuid NOT NULL REFERENCES public.festival_editions(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES public.event_sessions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, session_id)
);

CREATE INDEX IF NOT EXISTS user_itineraries_profile_idx
  ON public.user_itineraries (profile_id, edition_id);

ALTER TABLE public.user_itineraries ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER trg_user_itineraries_updated_at
  BEFORE UPDATE ON public.user_itineraries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "user_itineraries_owner_manage" ON public.user_itineraries
  FOR ALL TO authenticated
  USING (public.owns_profile(profile_id))
  WITH CHECK (public.owns_profile(profile_id));

-- Allow content_editor/director/super_admin full management on CMS tables
CREATE POLICY "editor_manage_faq" ON public.faq
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "editor_manage_notices" ON public.notices
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "editor_manage_assets" ON public.asset_registry
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "director_manage_release_approvals" ON public.release_approvals
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "staff_read_outbox" ON public.message_outbox
  FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[]));
