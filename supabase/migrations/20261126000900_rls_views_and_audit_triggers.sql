-- Migration 000900: Enable RLS on all tables, Public Views, Role-Scoped Policies & Audit Triggers

-- 1. Enable RLS (default deny) on every exposed table in public schema
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participant_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participant_emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guardian_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_escorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.festival_editions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rules_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.eligibility_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.capacity_buckets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pass_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pass_price_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entitlement_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compatibility_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interest_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.status_transitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auditions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qualification_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reservation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transfers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.checkin_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offline_reconciliation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rubric_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rubric_criteria ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.judge_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conflict_declarations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scorecards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appeals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institutional_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shift_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.volunteer_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsorship_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sponsor_deliverables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stalls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stall_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faq ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_outbox ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.message_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restricted_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.release_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.launch_gates ENABLE ROW LEVEL SECURITY;

-- 2. Public Views (expose strictly public non-sensitive fields)
CREATE OR REPLACE VIEW public.public_sponsors_view AS
SELECT
  s.id,
  s.edition_id,
  s.display_name,
  s.tier,
  s.approved_zone_id,
  s.website_url,
  s.alt_text,
  s.display_order
FROM public.sponsors s
WHERE s.status = 'published'
  AND s.is_published = true
  AND (s.visibility_starts_at IS NULL OR s.visibility_starts_at <= now())
  AND (s.visibility_ends_at IS NULL OR s.visibility_ends_at >= now());

GRANT SELECT ON public.public_sponsors_view TO anon, authenticated;

-- 3. Public Catalogue & Content Policies (anon + authenticated read published only)
CREATE POLICY "public_read_published_editions" ON public.festival_editions
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "staff_manage_editions" ON public.festival_editions
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]));

CREATE POLICY "public_read_flags" ON public.feature_flags
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "admin_manage_flags" ON public.feature_flags
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]));

CREATE POLICY "public_read_zones" ON public.zones
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "staff_manage_zones" ON public.zones
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "public_read_published_rooms" ON public.venue_rooms
  FOR SELECT TO anon, authenticated
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.event_sessions es
      WHERE es.room_id = venue_rooms.id AND es.is_published = true
    )
  );

CREATE POLICY "staff_manage_rooms" ON public.venue_rooms
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]));

CREATE POLICY "public_read_published_events" ON public.events
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "staff_manage_events" ON public.events
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','competition_lead','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead','content_editor']::public.app_role[]));

CREATE POLICY "public_read_divisions" ON public.divisions
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "public_read_published_rules" ON public.event_rules_versions
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

CREATE POLICY "staff_manage_rules" ON public.event_rules_versions
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','competition_lead','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead','content_editor']::public.app_role[]));

CREATE POLICY "public_read_published_sessions" ON public.event_sessions
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "staff_manage_sessions" ON public.event_sessions
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[]));

CREATE POLICY "public_read_eligibility_for_published_events" ON public.eligibility_policies
  FOR SELECT TO anon, authenticated
  USING (
    public.is_staff()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = eligibility_policies.event_id AND e.is_published = true)
  );

CREATE POLICY "staff_manage_capacity_buckets" ON public.capacity_buckets
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','registration','competition_lead','finance']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','registration','competition_lead','finance']::public.app_role[]));

CREATE POLICY "public_read_published_passes" ON public.pass_types
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "public_read_published_pass_prices" ON public.pass_price_versions
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

CREATE POLICY "staff_manage_pass_prices" ON public.pass_price_versions
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','finance']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','finance']::public.app_role[]));

CREATE POLICY "public_read_entitlement_rules" ON public.entitlement_rules
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "public_read_compatibility_rules" ON public.compatibility_rules
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "public_read_published_notices" ON public.notices
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

CREATE POLICY "public_read_published_faq" ON public.faq
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

CREATE POLICY "public_read_published_content_blocks" ON public.content_blocks
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR public.is_staff());

CREATE POLICY "editor_manage_content" ON public.content_blocks
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','content_editor']::public.app_role[]));

CREATE POLICY "public_read_story_panels" ON public.story_panels
  FOR SELECT TO anon, authenticated
  USING (
    public.is_staff()
    OR EXISTS (SELECT 1 FROM public.festival_editions fe WHERE fe.id = story_panels.edition_id AND fe.is_published = true)
  );

CREATE POLICY "public_read_published_sponsor_packages" ON public.sponsorship_packages
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_staff());

CREATE POLICY "public_read_published_results" ON public.results
  FOR SELECT TO anon, authenticated
  USING (
    (
      is_published = true
      AND EXISTS (SELECT 1 FROM public.feature_flags ff WHERE ff.key = 'public_results_enabled' AND ff.enabled = true)
    )
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead','judge']::public.app_role[])
  );

CREATE POLICY "public_read_published_inst_points" ON public.institutional_points
  FOR SELECT TO anon, authenticated
  USING (
    (
      is_published = true
      AND EXISTS (SELECT 1 FROM public.feature_flags ff WHERE ff.key = 'public_results_enabled' AND ff.enabled = true)
    )
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  );

-- 4. Identity, Institutions, Delegations & Participant Data (strict isolation)
CREATE POLICY "profiles_self_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(id)
    OR public.has_any_role(ARRAY['super_admin','director','registration','welfare_officer','institution_coordinator','volunteer_lead']::public.app_role[])
  );

CREATE POLICY "profiles_self_insert" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(id));

CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.owns_profile(id) OR public.has_any_role(ARRAY['super_admin','director']::public.app_role[]))
  WITH CHECK (public.owns_profile(id) OR public.has_any_role(ARRAY['super_admin','director']::public.app_role[]));

CREATE POLICY "role_assignments_select" ON public.role_assignments
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(user_id)
    OR public.has_any_role(ARRAY['super_admin','director']::public.app_role[])
  );

CREATE POLICY "role_assignments_manage" ON public.role_assignments
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]));

CREATE POLICY "institutions_read_verified_or_member" ON public.institutions
  FOR SELECT TO authenticated
  USING (
    verification_status = 'verified'
    OR created_by = auth.uid()
    OR public.in_institution(id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  );

CREATE POLICY "institutions_request_create" ON public.institutions
  FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() AND verification_status = 'pending');

CREATE POLICY "institution_memberships_scoped_read" ON public.institution_memberships
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  );

CREATE POLICY "institution_memberships_self_insert" ON public.institution_memberships
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(profile_id) AND status = 'pending');

CREATE POLICY "participant_profiles_scoped" ON public.participant_profiles
  FOR ALL TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration','institution_coordinator','welfare_officer']::public.app_role[])
  )
  WITH CHECK (public.owns_profile(profile_id));

-- Restricted tables: only owner and explicitly named welfare/registration roles
CREATE POLICY "emergency_contacts_restricted" ON public.participant_emergency_contacts
  FOR ALL TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','welfare_officer','checkin_staff']::public.app_role[])
  )
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "guardian_consents_restricted" ON public.guardian_consents
  FOR ALL TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','welfare_officer','registration','institution_coordinator']::public.app_role[])
  )
  WITH CHECK (public.owns_profile(profile_id));

CREATE POLICY "faculty_escorts_scoped" ON public.faculty_escorts
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.in_institution(institution_id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','welfare_officer','registration']::public.app_role[])
  );

-- Captains see ONLY their own delegation; members see their own delegation; nobody sees another institution
CREATE POLICY "delegations_scoped_read" ON public.delegations
  FOR SELECT TO authenticated
  USING (
    public.is_captain_of(id)
    OR EXISTS (
      SELECT 1 FROM public.delegation_members dm
      WHERE dm.delegation_id = delegations.id AND dm.profile_id = auth.uid()
    )
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  );

CREATE POLICY "delegations_captain_write" ON public.delegations
  FOR ALL TO authenticated
  USING (
    public.is_captain_of(id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator']::public.app_role[])
  )
  WITH CHECK (
    captain_profile_id = auth.uid()
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator']::public.app_role[])
  );

CREATE POLICY "delegation_members_scoped_read" ON public.delegation_members
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.is_captain_of(delegation_id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  );

CREATE POLICY "delegation_members_captain_manage" ON public.delegation_members
  FOR ALL TO authenticated
  USING (
    public.is_captain_of(delegation_id)
    OR public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  )
  WITH CHECK (
    public.is_captain_of(delegation_id)
    OR public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','institution_coordinator','registration']::public.app_role[])
  );

-- 5. Registration, Applications, Reservations, Orders, Tickets
CREATE POLICY "interest_registrations_staff_only" ON public.interest_registrations
  FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[]));

CREATE POLICY "applications_owner_or_captain_or_staff" ON public.applications
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(applicant_profile_id)
    OR (delegation_id IS NOT NULL AND public.is_captain_of(delegation_id))
    OR public.has_any_role(ARRAY['super_admin','director','registration','finance']::public.app_role[])
  );

CREATE POLICY "applications_owner_insert" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK (public.owns_profile(applicant_profile_id));

CREATE POLICY "applications_owner_or_staff_update" ON public.applications
  FOR UPDATE TO authenticated
  USING (
    public.owns_profile(applicant_profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[])
  )
  WITH CHECK (
    public.owns_profile(applicant_profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration']::public.app_role[])
  );

CREATE POLICY "team_entries_scoped" ON public.team_entries
  FOR SELECT TO authenticated
  USING (
    created_by = auth.uid()
    OR (delegation_id IS NOT NULL AND public.is_captain_of(delegation_id))
    OR EXISTS (SELECT 1 FROM public.team_members tm WHERE tm.team_entry_id = team_entries.id AND tm.profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','registration','competition_lead']::public.app_role[])
  );

CREATE POLICY "team_members_scoped" ON public.team_members
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR EXISTS (
      SELECT 1 FROM public.team_entries te
      WHERE te.id = team_members.team_entry_id
        AND (te.created_by = auth.uid() OR (te.delegation_id IS NOT NULL AND public.is_captain_of(te.delegation_id)))
    )
    OR public.has_any_role(ARRAY['super_admin','director','registration','competition_lead']::public.app_role[])
  );

CREATE POLICY "reservations_scoped" ON public.reservations
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration','finance']::public.app_role[])
  );

CREATE POLICY "orders_scoped" ON public.orders
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(buyer_profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','finance','registration']::public.app_role[])
  );

CREATE POLICY "payments_finance_or_owner" ON public.payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = payments.order_id AND o.buyer_profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','finance']::public.app_role[])
  );

CREATE POLICY "ledger_finance_only" ON public.ledger_entries
  FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','finance']::public.app_role[]));

CREATE POLICY "tickets_owner_or_checkin_staff" ON public.tickets
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration','checkin_staff','zone_staff']::public.app_role[])
  );

CREATE POLICY "ticket_entitlements_scoped" ON public.ticket_entitlements
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.tickets t
      WHERE t.id = ticket_entitlements.ticket_id
        AND (t.profile_id = auth.uid() OR public.has_any_role(ARRAY['super_admin','director','registration','checkin_staff','zone_staff']::public.app_role[]))
    )
  );

CREATE POLICY "checkin_events_staff_only" ON public.checkin_events
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','checkin_staff','zone_staff','registration']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','checkin_staff','zone_staff']::public.app_role[]));

-- 6. Competition, People Ops, Restricted Incidents & Audit
CREATE POLICY "submissions_owner_or_judge" ON public.submissions
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead','judge']::public.app_role[])
  );

CREATE POLICY "scorecards_judge_or_lead" ON public.scorecards
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.judge_assignments ja WHERE ja.id = scorecards.judge_assignment_id AND ja.judge_profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.judge_assignments ja WHERE ja.id = scorecards.judge_assignment_id AND ja.judge_profile_id = auth.uid())
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead']::public.app_role[])
  );

CREATE POLICY "certificates_owner_or_lead" ON public.certificates
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','competition_lead','volunteer_lead']::public.app_role[])
  );

CREATE POLICY "volunteer_applications_scoped" ON public.volunteer_applications
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[])
  );

CREATE POLICY "volunteer_documents_restricted" ON public.volunteer_documents
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','volunteer_lead','welfare_officer']::public.app_role[]));

CREATE POLICY "sponsors_staff_only" ON public.sponsors
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager']::public.app_role[]));

CREATE POLICY "vendor_applications_scoped" ON public.vendor_applications
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(applicant_profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','sponsor_vendor_manager','finance']::public.app_role[])
  );

CREATE POLICY "restricted_incidents_welfare_only" ON public.restricted_incidents
  FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','welfare_officer']::public.app_role[]));

CREATE POLICY "restricted_incidents_staff_report" ON public.restricted_incidents
  FOR INSERT TO authenticated
  WITH CHECK (public.is_staff() AND reported_by = auth.uid());

CREATE POLICY "support_cases_owner_or_staff" ON public.support_cases
  FOR SELECT TO authenticated
  USING (
    public.owns_profile(profile_id)
    OR public.has_any_role(ARRAY['super_admin','director','registration','welfare_officer']::public.app_role[])
  );

CREATE POLICY "audit_log_privileged_read" ON public.audit_log
  FOR SELECT TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director','finance','welfare_officer']::public.app_role[]));

CREATE POLICY "launch_gates_staff_read" ON public.launch_gates
  FOR SELECT TO authenticated
  USING (public.is_staff());

CREATE POLICY "launch_gates_director_manage" ON public.launch_gates
  FOR ALL TO authenticated
  USING (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]))
  WITH CHECK (public.has_any_role(ARRAY['super_admin','director']::public.app_role[]));

-- 7. Attach audit_log triggers to roles, flags, prices, capacity, statuses, money & restricted tables
DO $$
DECLARE
  t text;
  audited_tables text[] := ARRAY[
    'role_assignments',
    'feature_flags',
    'pass_price_versions',
    'capacity_buckets',
    'festival_editions',
    'events',
    'applications',
    'reservations',
    'delegations',
    'orders',
    'payments',
    'settlements',
    'ledger_entries',
    'refunds',
    'tickets',
    'guardian_consents',
    'participant_emergency_contacts',
    'restricted_incidents',
    'volunteer_documents',
    'sponsorship_agreements',
    'vendor_deposits',
    'release_approvals',
    'launch_gates'
  ];
BEGIN
  FOREACH t IN ARRAY audited_tables LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%I ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.record_audit_event();',
      t,
      t
    );
  END LOOP;
END
$$;
