-- Reversible rollback script for all Prompt 2 schema migrations (001000 down to 000100)
-- WARNING: Destructive. Never run against production with live data.

DROP VIEW IF EXISTS public.public_sponsors_view;
DROP VIEW IF EXISTS public.public_marketplace_view;
DROP VIEW IF EXISTS public.public_certificate_verify_view;
DROP FUNCTION IF EXISTS public.prevent_sponsor_bay_sale() CASCADE;
DROP FUNCTION IF EXISTS public.enforce_volunteer_shift_assignment() CASCADE;
DROP TABLE IF EXISTS public.volunteer_emergency_contacts CASCADE;

DROP FUNCTION IF EXISTS public.revoke_ticket_and_set_status(uuid, text, text, uuid);
DROP FUNCTION IF EXISTS public.fulfill_paid_order(uuid, text, text, text, text, text, integer, text, text, text, jsonb);
DROP FUNCTION IF EXISTS public.release_expired_holds();
DROP FUNCTION IF EXISTS public.create_hold(uuid);
DROP FUNCTION IF EXISTS public.record_application_draft_revision() CASCADE;
DROP TABLE IF EXISTS public.participant_category_allocations CASCADE;
DROP TABLE IF EXISTS public.application_draft_revisions CASCADE;
DROP TABLE IF EXISTS public.user_itineraries CASCADE;
DROP TABLE IF EXISTS public.rate_limit_events CASCADE;
DROP TABLE IF EXISTS public.launch_gates CASCADE;
DROP TABLE IF EXISTS public.release_approvals CASCADE;
DROP TABLE IF EXISTS public.restricted_incidents CASCADE;
DROP TABLE IF EXISTS public.referral_codes CASCADE;
DROP TABLE IF EXISTS public.message_deliveries CASCADE;
DROP TABLE IF EXISTS public.message_outbox CASCADE;
DROP TABLE IF EXISTS public.support_cases CASCADE;
DROP TABLE IF EXISTS public.asset_registry CASCADE;
DROP TABLE IF EXISTS public.content_blocks CASCADE;
DROP TABLE IF EXISTS public.faq CASCADE;
DROP TABLE IF EXISTS public.notices CASCADE;

DROP TABLE IF EXISTS public.vendor_deposits CASCADE;
DROP TABLE IF EXISTS public.vendor_credentials CASCADE;
DROP TABLE IF EXISTS public.stall_allocations CASCADE;
DROP TABLE IF EXISTS public.vendor_applications CASCADE;
DROP TABLE IF EXISTS public.stalls CASCADE;
DROP TABLE IF EXISTS public.sponsor_deliverables CASCADE;
DROP TABLE IF EXISTS public.sponsorship_agreements CASCADE;
DROP TABLE IF EXISTS public.sponsorship_packages CASCADE;
DROP TABLE IF EXISTS public.sponsor_assets CASCADE;
DROP TABLE IF EXISTS public.sponsors CASCADE;
DROP TABLE IF EXISTS public.volunteer_attendance CASCADE;
DROP TABLE IF EXISTS public.shift_assignments CASCADE;
DROP TABLE IF EXISTS public.volunteer_documents CASCADE;
DROP TABLE IF EXISTS public.volunteer_applications CASCADE;
DROP TABLE IF EXISTS public.shifts CASCADE;
DROP TABLE IF EXISTS public.volunteer_posts CASCADE;

DROP TABLE IF EXISTS public.story_panels CASCADE;
DROP TABLE IF EXISTS public.certificates CASCADE;
DROP TABLE IF EXISTS public.institutional_points CASCADE;
DROP TABLE IF EXISTS public.results CASCADE;
DROP TABLE IF EXISTS public.appeals CASCADE;
DROP TABLE IF EXISTS public.score_values CASCADE;
DROP TABLE IF EXISTS public.scorecards CASCADE;
DROP TABLE IF EXISTS public.conflict_declarations CASCADE;
DROP TABLE IF EXISTS public.judge_assignments CASCADE;
DROP TABLE IF EXISTS public.rubric_criteria CASCADE;
DROP TABLE IF EXISTS public.rubric_versions CASCADE;
DROP TABLE IF EXISTS public.submissions CASCADE;

DROP TABLE IF EXISTS public.offline_reconciliation CASCADE;
DROP TABLE IF EXISTS public.checkin_events CASCADE;
DROP TABLE IF EXISTS public.ticket_entitlements CASCADE;
DROP TABLE IF EXISTS public.tickets CASCADE;
DROP TABLE IF EXISTS public.transfers CASCADE;
DROP TABLE IF EXISTS public.refunds CASCADE;
DROP TABLE IF EXISTS public.ledger_entries CASCADE;
DROP TABLE IF EXISTS public.settlements CASCADE;
DROP TABLE IF EXISTS public.payment_events CASCADE;
DROP TABLE IF EXISTS public.payments CASCADE;
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;

DROP TABLE IF EXISTS public.waitlist_entries CASCADE;
DROP TABLE IF EXISTS public.reservation_items CASCADE;
DROP TABLE IF EXISTS public.reservations CASCADE;
DROP TABLE IF EXISTS public.qualification_results CASCADE;
DROP TABLE IF EXISTS public.auditions CASCADE;
DROP TABLE IF EXISTS public.team_members CASCADE;
DROP TABLE IF EXISTS public.team_entries CASCADE;
DROP TABLE IF EXISTS public.applications CASCADE;
DROP TABLE IF EXISTS public.status_transitions CASCADE;
DROP TABLE IF EXISTS public.interest_registrations CASCADE;
DROP TABLE IF EXISTS public.delegation_members CASCADE;
DROP TABLE IF EXISTS public.delegations CASCADE;

DROP TABLE IF EXISTS public.compatibility_rules CASCADE;
DROP TABLE IF EXISTS public.entitlement_rules CASCADE;
DROP TABLE IF EXISTS public.pass_price_versions CASCADE;
DROP TABLE IF EXISTS public.pass_types CASCADE;
DROP TABLE IF EXISTS public.capacity_buckets CASCADE;
DROP TABLE IF EXISTS public.eligibility_policies CASCADE;
DROP TABLE IF EXISTS public.event_sessions CASCADE;
DROP TABLE IF EXISTS public.event_rules_versions CASCADE;
DROP TABLE IF EXISTS public.divisions CASCADE;
DROP TABLE IF EXISTS public.events CASCADE;
DROP TABLE IF EXISTS public.venue_rooms CASCADE;
DROP TABLE IF EXISTS public.zones CASCADE;
DROP TABLE IF EXISTS public.feature_flags CASCADE;
DROP TABLE IF EXISTS public.festival_editions CASCADE;

DROP TABLE IF EXISTS public.faculty_escorts CASCADE;
DROP TABLE IF EXISTS public.guardian_consents CASCADE;
DROP TABLE IF EXISTS public.participant_emergency_contacts CASCADE;
DROP TABLE IF EXISTS public.participant_profiles CASCADE;
DROP TABLE IF EXISTS public.institution_memberships CASCADE;
DROP TABLE IF EXISTS public.institutions CASCADE;
DROP TABLE IF EXISTS public.role_assignments CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.audit_log CASCADE;

DROP FUNCTION IF EXISTS public.handle_new_auth_user() CASCADE;
DROP FUNCTION IF EXISTS public.check_and_increment_rate_limit(text, integer, integer);
DROP FUNCTION IF EXISTS public.enforce_capacity_floor();
DROP FUNCTION IF EXISTS public.enforce_application_status_transition();
DROP FUNCTION IF EXISTS public.is_captain_of(uuid);
DROP FUNCTION IF EXISTS public.in_institution(uuid);
DROP FUNCTION IF EXISTS public.owns_profile(uuid);
DROP FUNCTION IF EXISTS public.is_staff();
DROP FUNCTION IF EXISTS public.has_any_role(public.app_role[]);
DROP FUNCTION IF EXISTS public.has_role(public.app_role);
DROP FUNCTION IF EXISTS public.record_audit_event();
DROP FUNCTION IF EXISTS public.prevent_append_only_mutation();
DROP FUNCTION IF EXISTS public.set_updated_at();

DROP TYPE IF EXISTS public.app_role;
