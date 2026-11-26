export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppRole =
  | 'super_admin'
  | 'director'
  | 'finance'
  | 'registration'
  | 'institution_coordinator'
  | 'competition_lead'
  | 'judge'
  | 'checkin_staff'
  | 'zone_staff'
  | 'volunteer_lead'
  | 'sponsor_vendor_manager'
  | 'content_editor'
  | 'welfare_officer';

type GenericTable<Row, Insert = Partial<Row>, Update = Partial<Row>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      audit_log: GenericTable<{
        id: string;
        table_name: string;
        record_id: string | null;
        action: 'INSERT' | 'UPDATE' | 'DELETE';
        actor_id: string | null;
        correlation_id: string;
        before_data: Json | null;
        after_data: Json | null;
        created_at: string;
      }>;
      profiles: GenericTable<{
        id: string;
        email: string;
        full_name: string;
        phone: string | null;
        preferred_locale: 'en' | 'hi';
        account_types: string[];
        marketing_opt_in: boolean;
        transactional_consent_at: string | null;
        onboarding_completed_at: string | null;
        onboarding_step: number;
        onboarding_draft: Json;
        under_18_flagged: boolean;
        data_export_requested_at: string | null;
        deletion_requested_at: string | null;
        deleted_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      role_assignments: GenericTable<{
        id: string;
        user_id: string;
        role: AppRole;
        reason: string;
        granted_by: string | null;
        expires_at: string | null;
        revoked_at: string | null;
        revoked_by: string | null;
        revoke_reason: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      institutions: GenericTable<{
        id: string;
        slug: string;
        name: string;
        institution_type: 'school' | 'college' | 'training_institute' | 'other';
        city: string;
        verification_status: 'pending' | 'verified' | 'rejected';
        verified_by: string | null;
        verified_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      institution_memberships: GenericTable<{
        id: string;
        institution_id: string;
        profile_id: string;
        member_role: 'student' | 'captain' | 'faculty_coordinator' | 'escort';
        status: 'pending' | 'active' | 'revoked';
        verified_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      participant_profiles: GenericTable<{
        id: string;
        profile_id: string;
        institution_id: string | null;
        division: 'school' | 'college' | 'open';
        class_or_course: string | null;
        age_band: 'under_14' | '14_17' | '18_plus';
        is_18_plus: boolean;
        accessibility_notes: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      participant_emergency_contacts: GenericTable<{
        id: string;
        profile_id: string;
        contact_name: string;
        relationship: string;
        contact_phone: string;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      guardian_consents: GenericTable<{
        id: string;
        profile_id: string;
        institution_id: string | null;
        guardian_name: string;
        guardian_phone: string;
        guardian_email: string | null;
        consent_doc_path: string | null;
        consent_version: number;
        status: 'pending' | 'verified' | 'rejected' | 'revoked';
        verified_by: string | null;
        verified_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      faculty_escorts: GenericTable<{
        id: string;
        institution_id: string;
        profile_id: string | null;
        full_name: string;
        phone: string;
        email: string;
        is_adult_confirmed: boolean;
        status: 'nominated' | 'verified' | 'inactive';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      festival_editions: GenericTable<{
        id: string;
        slug: string;
        name: string;
        subtitle: string;
        city: string;
        venue_name: string | null;
        venue_address: string | null;
        venue_confirmed: boolean;
        timezone: string;
        starts_at: string;
        ends_at: string;
        lifecycle_status:
          | 'draft'
          | 'interest_open'
          | 'registration_open'
          | 'paused'
          | 'sold_out'
          | 'postponed'
          | 'cancelled'
          | 'completed';
        deadline_config: Json;
        is_published: boolean;
        version: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      feature_flags: GenericTable<{
        key: string;
        enabled: boolean;
        description: string;
        updated_reason: string | null;
        updated_by: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      zones: GenericTable<{
        id: string;
        public_name: string;
        public_name_hi: string;
        internal_alias: string;
        discipline: string;
        discipline_hi: string;
        accent: string;
        story_role: string;
        story_role_hi: string;
        motif: string;
        city_map_panel: string;
        city_map_panel_hi: string;
        permission_status: 'pending' | 'cleared' | 'restricted';
        sort_order: number;
        is_published: boolean;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      venue_rooms: GenericTable<{
        id: string;
        edition_id: string;
        zone_id: string | null;
        name: string;
        name_hi: string;
        planned_capacity: number;
        is_confirmed: boolean;
        notes: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      events: GenericTable<{
        id: string;
        edition_id: string;
        zone_id: string;
        title: string;
        title_hi: string;
        summary: string;
        summary_hi: string;
        booking_unit: 'team' | 'person' | 'act' | 'seat' | 'audience';
        team_min_size: number;
        team_max_size: number;
        reserve_allowed: number;
        cap_total: number | null;
        is_competitive: boolean;
        is_common_activity: boolean;
        requires_both_days: boolean;
        requires_audition: boolean;
        requires_18_plus: boolean;
        permission_status: 'open' | 'hold' | 'cleared' | 'disabled';
        status: 'draft' | 'published' | 'paused' | 'closed' | 'cancelled';
        prize_pool_paise: number | null;
        prize_confirmed: boolean;
        is_published: boolean;
        version: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      divisions: GenericTable<{
        id: string;
        name: string;
        name_hi: string;
        min_viable_entries: number;
        description: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      event_rules_versions: GenericTable<{
        id: string;
        event_id: string;
        version: number;
        status: 'draft' | 'approved' | 'published' | 'archived';
        rules_en: string;
        rules_hi: string;
        equipment_notes: string | null;
        allowed_tools: string | null;
        appeal_window_minutes: number;
        approved_by: string | null;
        approved_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      event_sessions: GenericTable<{
        id: string;
        edition_id: string;
        event_id: string | null;
        room_id: string;
        title: string;
        title_hi: string;
        session_kind: string;
        starts_at: string;
        ends_at: string;
        reporting_buffer_minutes: number;
        movement_buffer_minutes: number;
        is_potential_final: boolean;
        is_online: boolean;
        is_published: boolean;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      eligibility_policies: GenericTable<{
        id: string;
        event_id: string;
        allowed_divisions: string[];
        min_age: number | null;
        requires_18_plus: boolean;
        requires_guardian_if_minor: boolean;
        requires_faculty_escort_if_school: boolean;
        escort_ratio_max_minors: number;
        notes: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      capacity_buckets: GenericTable<{
        id: string;
        edition_id: string;
        bucket_type: 'day' | 'room' | 'competition' | 'complimentary';
        bucket_key: string;
        target_date: string | null;
        event_id: string | null;
        room_id: string | null;
        total_capacity: number;
        committed_count: number;
        sponsor_subcap: number | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      pass_types: GenericTable<{
        id: string;
        public_name: string;
        public_name_hi: string;
        internal_alias: string;
        validity_days: 1 | 2;
        competitive_choices: 0 | 1 | 2;
        summary: string;
        summary_hi: string;
        sort_order: number;
        is_published: boolean;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      pass_price_versions: GenericTable<{
        id: string;
        edition_id: string;
        pass_type_id: string;
        version: number;
        currency: 'INR';
        public_price_paise: number;
        institution_price_paise: number;
        institution_min_members: number;
        status: 'draft' | 'approved' | 'published' | 'archived';
        effective_from: string | null;
        approved_by: string | null;
        approved_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      entitlement_rules: GenericTable<{
        id: string;
        pass_type_id: string;
        event_id: string;
        entitlement_mode: 'included' | 'common_reserved' | 'competitive_choice';
        consumes_choice_count: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      compatibility_rules: GenericTable<{
        id: string;
        edition_id: string;
        event_a_id: string;
        event_b_id: string;
        is_compatible: boolean;
        reason: string;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      delegations: GenericTable<{
        id: string;
        edition_id: string;
        institution_id: string;
        captain_profile_id: string;
        faculty_escort_id: string | null;
        delegation_code: string;
        status: 'draft' | 'submitted' | 'verified' | 'locked' | 'cancelled';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      delegation_members: GenericTable<{
        id: string;
        delegation_id: string;
        edition_id: string;
        profile_id: string;
        intended_pass_type_id: string | null;
        member_status: 'invited' | 'accepted' | 'verified' | 'removed';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      interest_registrations: GenericTable<{
        id: string;
        edition_id: string;
        full_name: string;
        email: string;
        phone: string | null;
        applicant_role: 'visitor' | 'student' | 'captain' | 'faculty' | 'vendor' | 'sponsor';
        institution_name: string | null;
        categories_of_interest: string[];
        preferred_dates: string[];
        transactional_consent: boolean;
        marketing_opt_in: boolean;
        source_locale: 'en' | 'hi';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      applications: GenericTable<{
        id: string;
        edition_id: string;
        applicant_profile_id: string;
        delegation_id: string | null;
        pass_type_id: string;
        chosen_dates: string[];
        status: string;
        review_notes: string | null;
        reviewed_by: string | null;
        reviewed_at: string | null;
        submitted_at: string | null;
        draft_version: number;
        terms_version: number;
        terms_accepted_at: string | null;
        division_id: string | null;
        selected_events: string[];
        reserved_common_events: string[];
        reserve_events: string[];
        computed_total_paise: number;
        missing_items: unknown[];
        idempotency_key: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      application_draft_revisions: GenericTable<{
        id: string;
        application_id: string;
        version: number;
        snapshot: Record<string, unknown>;
        created_by: string | null;
        created_at: string;
      }>;
      participant_category_allocations: GenericTable<{
        id: string;
        edition_id: string;
        profile_id: string;
        event_id: string;
        application_id: string;
        reservation_id: string | null;
        allocation_role: 'player' | 'reserve' | 'common';
        status: 'held' | 'confirmed' | 'released' | 'expired';
        created_at: string;
        updated_at: string;
      }>;
      message_deliveries: GenericTable<{
        id: string;
        outbox_id: string;
        provider: string;
        provider_message_id: string | null;
        delivery_status: 'queued' | 'delivered' | 'bounced' | 'complained' | 'failed';
        raw_event: Record<string, unknown>;
        created_at: string;
      }>;
      launch_gates: GenericTable<{
        id: string;
        edition_id: string;
        slug: string;
        name: string;
        due_at: string;
        evidence: string | null;
        approver_id: string | null;
        approved_at: string | null;
        status: 'unapproved' | 'in_review' | 'approved' | 'failed';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      story_panels: GenericTable<{
        id: string;
        edition_id: string;
        zone_id: string;
        panel_title: string;
        panel_title_hi: string;
        city_landmark: string;
        city_landmark_hi: string;
        restoration_status: 'fractured' | 'in_progress' | 'restored';
        restored_at: string | null;
        sort_order: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      sponsors: GenericTable<{
        id: string;
        edition_id: string;
        display_name: string;
        legal_name: string;
        tier: string;
        approved_zone_id: string | null;
        website_url: string | null;
        alt_text: string;
        display_order: number;
        status: string;
        is_published: boolean;
        visibility_starts_at: string | null;
        visibility_ends_at: string | null;
        owner_profile_id: string | null;
        benefits_summary: string | null;
        activation_bays: string[];
        rights_evidence: string | null;
        published_approved_by: string | null;
        hero_placement_agreed: boolean;
        light_logo_url: string | null;
        dark_logo_url: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      sponsor_assets: GenericTable<{
        id: string;
        sponsor_id: string;
        variant: 'light' | 'dark' | 'monochrome';
        private_storage_path: string;
        public_storage_path: string | null;
        rights_evidence: string | null;
        approved_by: string | null;
        approved_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      sponsorship_agreements: GenericTable<{
        id: string;
        sponsor_id: string;
        package_id: string | null;
        contract_amount_paise: number;
        cleared_amount_paise: number;
        currency: 'INR';
        daily_guest_comp_cap: number;
        signed_at: string | null;
        status: 'draft' | 'signed' | 'active' | 'fulfilled' | 'cancelled';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      sponsor_deliverables: GenericTable<{
        id: string;
        agreement_id: string;
        deliverable_title: string;
        due_at: string | null;
        completed_at: string | null;
        evidence_url: string | null;
        status: 'pending' | 'scheduled' | 'delivered' | 'waived';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      vendor_applications: GenericTable<{
        id: string;
        edition_id: string;
        applicant_profile_id: string | null;
        business_name: string;
        contact_name: string;
        contact_email: string;
        contact_phone: string;
        stall_type: 'food' | 'retail' | 'creator';
        products_summary: string;
        power_requirement: string | null;
        fssai_license_no: string | null;
        docs_storage_path: string | null;
        staff_names: string[];
        accessibility_needs: string | null;
        load_in_notes: string | null;
        prohibited_goods_accepted: boolean;
        decline_reason: string | null;
        sponsor_id: string | null;
        status: 'submitted' | 'under_review' | 'approved' | 'allocated' | 'declined' | 'withdrawn';
        is_published: boolean;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      stall_allocations: GenericTable<{
        id: string;
        stall_id: string;
        vendor_application_id: string;
        sponsor_agreement_id: string | null;
        load_in_slot: string | null;
        handover_slot: string | null;
        advance_paid_paise: number;
        balance_paid_paise: number;
        status: 'allocated' | 'deposit_paid' | 'settled' | 'handed_over' | 'cancelled';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      vendor_credentials: GenericTable<{
        id: string;
        stall_allocation_id: string;
        staff_name: string;
        token_hash: string;
        status: 'issued' | 'active' | 'revoked';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      vendor_deposits: GenericTable<{
        id: string;
        stall_allocation_id: string;
        currency: 'INR';
        deposit_paise: number;
        liability_status: 'pending' | 'held_liability' | 'refund_approved' | 'refunded' | 'forfeited';
        damage_notes: string | null;
        refunded_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      volunteer_applications: GenericTable<{
        id: string;
        edition_id: string;
        profile_id: string | null;
        full_name: string;
        email: string;
        phone: string;
        institution_or_course: string | null;
        is_18_plus: boolean;
        preferred_post_1: string | null;
        preferred_post_2: string | null;
        preferred_shift: 'A' | 'B' | 'either' | null;
        available_dates: string[];
        training_available: boolean;
        drill_available: boolean;
        rehearsal_available: boolean;
        intake_channel: 'email_import' | 'web_form';
        status: 'received' | 'screening' | 'shortlisted' | 'selected' | 'reserve' | 'declined' | 'withdrawn';
        assigned_lead_id: string | null;
        skills: string | null;
        experience: string | null;
        email_received_at: string | null;
        review_notes: string | null;
        call_scheduled_at: string | null;
        accepted_by_volunteer_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      volunteer_documents: GenericTable<{
        id: string;
        volunteer_application_id: string;
        doc_kind: 'resume_pdf' | 'guardian_consent';
        storage_path: string;
        mime_type: string;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      volunteer_emergency_contacts: GenericTable<{
        id: string;
        volunteer_application_id: string;
        contact_name: string;
        relationship: string;
        contact_phone: string;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      shift_assignments: GenericTable<{
        id: string;
        shift_id: string;
        volunteer_application_id: string;
        post_id: string;
        supervisor_profile_id: string | null;
        is_relief: boolean;
        accepted_at: string | null;
        override_reason: string | null;
        status: 'assigned' | 'confirmed' | 'reassigned' | 'cancelled';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      volunteer_attendance: GenericTable<{
        id: string;
        shift_assignment_id: string;
        check_in_at: string | null;
        check_out_at: string | null;
        verified_minutes: number;
        verified_by: string | null;
        training_12dec: boolean;
        drill_18dec: boolean;
        rehearsal_23dec: boolean;
        handover_notes: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      certificates: GenericTable<{
        id: string;
        idempotency_key: string;
        verification_code: string;
        edition_id: string;
        profile_id: string;
        event_id: string | null;
        certificate_type: 'participation' | 'merit' | 'winner' | 'volunteer';
        status: 'issued' | 'revoked';
        issued_by: string | null;
        issued_at: string;
        revoked_at: string | null;
        revoke_reason: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      sponsorship_packages: GenericTable<{
        id: string;
        edition_id: string;
        tier: 'presenting' | 'zone' | 'community';
        title: string;
        quantity_planned: number;
        ask_paise: number;
        currency: 'INR';
        included_bays: number;
        deliverables_summary: string;
        is_published: boolean;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      stalls: GenericTable<{
        id: string;
        edition_id: string;
        stall_code: string;
        stall_type: 'food' | 'retail' | 'creator' | 'sponsor_bay';
        size_label: string;
        two_day_fee_paise: number;
        deposit_paise: number;
        currency: 'INR';
        is_paid_inventory: boolean;
        status: 'available' | 'allocated' | 'occupied' | 'closed';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      orders: GenericTable<{
        id: string;
        edition_id: string;
        buyer_profile_id: string;
        delegation_id: string | null;
        application_id: string | null;
        reservation_id: string | null;
        idempotency_key: string | null;
        currency: 'INR';
        subtotal_paise: number;
        discount_paise: number;
        total_paise: number;
        payment_status:
          | 'pending'
          | 'authorized'
          | 'captured'
          | 'settled'
          | 'failed'
          | 'refund_pending'
          | 'refunded'
          | 'cancelled';
        terms_version: number;
        terms_accepted_at: string | null;
        terms_snapshot: Record<string, unknown>;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      order_items: GenericTable<{
        id: string;
        order_id: string;
        application_id: string | null;
        pass_type_id: string | null;
        pass_price_version_id: string | null;
        quantity: number;
        unit_price_paise: number;
        line_total_paise: number;
        currency: 'INR';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      payments: GenericTable<{
        id: string;
        order_id: string;
        provider: string;
        provider_order_id: string;
        provider_payment_id: string | null;
        currency: 'INR';
        amount_paise: number;
        status: 'created' | 'authorized' | 'captured' | 'failed' | 'refunded' | 'disputed';
        captured_at: string | null;
        raw_metadata: Record<string, unknown>;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      payment_events: GenericTable<{
        id: string;
        provider: string;
        provider_event_id: string;
        event_type: string;
        payment_id: string | null;
        signature_verified: boolean;
        payload: Record<string, unknown>;
        processed_at: string | null;
        created_at: string;
      }>;
      settlements: GenericTable<{
        id: string;
        provider: string;
        provider_settlement_id: string;
        currency: 'INR';
        gross_paise: number;
        fee_paise: number;
        net_paise: number;
        settled_at: string;
        reconciled_by: string | null;
        reconciled_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      ledger_entries: GenericTable<{
        id: string;
        edition_id: string;
        entry_type:
          | 'pass_receipt'
          | 'stall_fee'
          | 'sponsor_cash'
          | 'processing_fee'
          | 'refund'
          | 'deposit_liability'
          | 'deposit_refund'
          | 'adjustment';
        direction: 'credit' | 'debit';
        currency: 'INR';
        amount_paise: number;
        is_restricted_liability: boolean;
        reference_table: string;
        reference_id: string;
        description: string;
        requested_by: string | null;
        approved_by: string | null;
        created_at: string;
        created_by: string | null;
      }>;
      refunds: GenericTable<{
        id: string;
        order_id: string;
        payment_id: string | null;
        currency: 'INR';
        amount_paise: number;
        reason: string;
        status: 'requested' | 'approved' | 'initiated' | 'settled' | 'rejected';
        maker_checker_status: 'pending_maker' | 'pending_checker' | 'approved' | 'rejected';
        requested_by: string | null;
        approved_by: string | null;
        second_approver_id: string | null;
        approved_at: string | null;
        provider_refund_id: string | null;
        settled_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      transfers: GenericTable<{
        id: string;
        edition_id: string;
        from_profile_id: string;
        to_profile_id: string;
        application_id: string;
        from_ticket_id: string | null;
        to_ticket_id: string | null;
        reason: string | null;
        status: 'requested' | 'eligibility_checked' | 'completed' | 'rejected';
        approved_by: string | null;
        completed_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      tickets: GenericTable<{
        id: string;
        edition_id: string;
        profile_id: string;
        application_id: string;
        order_id: string | null;
        pass_type_id: string;
        ticket_code: string;
        token_hash: string;
        validity_dates: string[];
        status: 'issued' | 'active' | 'used' | 'revoked' | 'transferred' | 'refunded';
        revoked_at: string | null;
        revoke_reason: string | null;
        upgraded_from_ticket_id: string | null;
        qr_token_version: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      ticket_entitlements: GenericTable<{
        id: string;
        ticket_id: string;
        event_id: string;
        entitlement_kind: 'included' | 'common_reserved' | 'competitive_choice';
        status: 'active' | 'revoked' | 'used';
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      volunteer_posts: GenericTable<{
        id: string;
        edition_id: string;
        title: string;
        title_hi: string;
        posts_per_shift: number;
        requires_adult: boolean;
        notes: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      shifts: GenericTable<{
        id: string;
        edition_id: string;
        shift_code: 'A' | 'B';
        shift_date: string;
        starts_at: string;
        ends_at: string;
        handover_minutes: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      rate_limit_events: GenericTable<{
        id: string;
        bucket_key: string;
        window_start: string;
        attempts: number;
        created_at: string;
        updated_at: string;
      }>;
      rubric_versions: GenericTable<{
        id: string;
        event_id: string;
        version: number;
        status: 'draft' | 'approved' | 'published' | 'archived';
        max_total_score: number;
        tie_breaker_notes: string | null;
        approved_by: string | null;
        approved_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      rubric_criteria: GenericTable<{
        id: string;
        rubric_version_id: string;
        criterion_key: string;
        label: string;
        label_hi: string;
        weight_points: number;
        sort_order: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      user_itineraries: GenericTable<{
        id: string;
        edition_id: string;
        profile_id: string;
        session_id: string;
        created_at: string;
        updated_at: string;
      }>;
      content_blocks: GenericTable<{
        id: string;
        edition_id: string;
        block_key: string;
        locale: 'en' | 'hi';
        title: string;
        body: string;
        status: 'draft' | 'in_review' | 'published' | 'archived';
        version: number;
        published_at: string | null;
        published_by: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      asset_registry: GenericTable<{
        id: string;
        storage_bucket: string;
        storage_path: string;
        alt_text: string;
        source: string;
        licence: string;
        approval_status: 'pending' | 'approved' | 'rejected' | 'expired';
        approved_by: string | null;
        approved_at: string | null;
        expires_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      support_cases: GenericTable<{
        id: string;
        edition_id: string;
        profile_id: string | null;
        sender_name: string;
        sender_email: string;
        topic: string;
        message: string;
        consent_given: boolean;
        status: 'open' | 'in_progress' | 'resolved' | 'closed';
        assigned_to: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      message_outbox: GenericTable<{
        id: string;
        edition_id: string | null;
        recipient_profile_id: string | null;
        recipient_email: string;
        template_key: string;
        locale: 'en' | 'hi';
        payload: Record<string, unknown>;
        status: 'queued' | 'sending' | 'sent' | 'failed' | 'cancelled';
        attempts: number;
        next_attempt_at: string;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      release_approvals: GenericTable<{
        id: string;
        edition_id: string;
        scope: string;
        entity_table: string;
        entity_id: string;
        impact_summary: string | null;
        requested_by: string | null;
        approved_by: string | null;
        status: 'pending' | 'approved' | 'rejected';
        approved_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      faq: GenericTable<{
        id: string;
        edition_id: string;
        category: string;
        locale: 'en' | 'hi';
        question: string;
        answer: string;
        sort_order: number;
        status: 'draft' | 'published' | 'archived';
        version: number;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
      notices: GenericTable<{
        id: string;
        edition_id: string;
        severity: 'info' | 'warning' | 'emergency';
        locale: 'en' | 'hi';
        title: string;
        body: string;
        status: 'draft' | 'published' | 'archived';
        published_at: string | null;
        expires_at: string | null;
        created_at: string;
        updated_at: string;
        created_by: string | null;
      }>;
    };
    Views: {
      public_sponsors_view: {
        Row: {
          id: string;
          edition_id: string;
          display_name: string;
          tier: string;
          approved_zone_id: string | null;
          website_url: string | null;
          alt_text: string;
          display_order: number;
          hero_placement_agreed: boolean;
          light_logo_url: string | null;
          dark_logo_url: string | null;
        };
        Relationships: [];
      };
      public_marketplace_view: {
        Row: {
          id: string;
          edition_id: string;
          business_name: string;
          stall_type: 'food' | 'retail' | 'creator';
          products_summary: string;
          stall_code: string;
          size_label: string;
        };
        Relationships: [];
      };
      public_certificate_verify_view: {
        Row: {
          verification_code: string;
          recipient_name: string;
          certificate_type: 'participation' | 'merit' | 'winner' | 'volunteer';
          event_id: string | null;
          status: 'issued' | 'revoked';
          issued_at: string;
          revoked_at: string | null;
          revoke_reason: string | null;
        };
        Relationships: [];
      };
      public_results_view: {
        Row: {
          id: string;
          edition_id: string;
          event_id: string;
          division_id: 'school' | 'college' | 'open';
          rank: number;
          final_score: number | null;
          participant_display_name: string;
          institution_name: string | null;
          is_delayed: boolean;
          signed_off_at: string | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      has_role: { Args: { target_role: AppRole }; Returns: boolean };
      has_any_role: { Args: { target_roles: AppRole[] }; Returns: boolean };
      is_staff: { Args: Record<string, never>; Returns: boolean };
      owns_profile: { Args: { target_profile_id: string }; Returns: boolean };
      is_captain_of: { Args: { target_delegation_id: string }; Returns: boolean };
      in_institution: { Args: { target_institution_id: string }; Returns: boolean };
      check_and_increment_rate_limit: {
        Args: { p_bucket_key: string; p_max_attempts: number; p_window_seconds: number };
        Returns: { allowed: boolean; remaining: number; reset_at: string }[];
      };
      create_hold: {
        Args: { p_application_id: string };
        Returns: Record<string, unknown>;
      };
      release_expired_holds: {
        Args: Record<string, never>;
        Returns: number;
      };
      fulfill_paid_order: {
        Args: {
          p_order_id: string;
          p_provider: string;
          p_provider_order_id: string;
          p_provider_payment_id: string;
          p_provider_event_id: string;
          p_event_type: string;
          p_amount_paise: number;
          p_currency: string;
          p_token_hash: string;
          p_ticket_code: string;
          p_raw_payload?: Record<string, unknown>;
        };
        Returns: Record<string, unknown>;
      };
      revoke_ticket_and_set_status: {
        Args: {
          p_ticket_id: string;
          p_new_status: string;
          p_reason: string;
          p_actor_id: string;
        };
        Returns: Record<string, unknown>;
      };
      process_checkin_scan: {
        Args: {
          p_token_hash: string;
          p_scan_date: string;
          p_event_kind: string;
          p_room_id: string | null;
          p_lane_code: string;
          p_reason: string | null;
          p_scanned_by: string;
          p_is_offline_sync?: boolean;
        };
        Returns: Record<string, unknown>;
      };
      purge_expired_contact_exports: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
    Enums: {
      app_role: AppRole;
    };
    CompositeTypes: Record<string, never>;
  };
}
