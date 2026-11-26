import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const EDITION_ID = '11111111-1111-4111-8111-111111112026';
const USER_A = 'aaaa0000-0000-4000-8000-000000000001';
const USER_B = 'bbbb0000-0000-4000-8000-000000000002';
const CAPTAIN_A = 'cccc0000-0000-4000-8000-000000000003';
const CAPTAIN_B = 'dddd0000-0000-4000-8000-000000000004';
const STAFF_WELFARE = 'eeee0000-0000-4000-8000-000000000005';
const STAFF_ZONE = 'ffff0000-0000-4000-8000-000000000006';

let db: PGlite;

async function asRole(role: 'anon' | 'authenticated', uid: string | null, fn: () => Promise<void>) {
  await db.exec('BEGIN;');
  try {
    if (uid) {
      await db.query(`SELECT set_config('request.jwt.claims', $1, true);`, [
        JSON.stringify({ sub: uid, role }),
      ]);
    } else {
      await db.query(`SELECT set_config('request.jwt.claims', '{}', true);`);
    }
    await db.exec(`SET LOCAL ROLE ${role};`);
    await fn();
  } finally {
    await db.exec('ROLLBACK;');
  }
}

beforeAll(async () => {
  db = new PGlite();

  // Bootstrap minimal Supabase auth schema and roles for local PostgreSQL verification
  await db.exec(`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        CREATE ROLE anon NOLOGIN;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        CREATE ROLE authenticated NOLOGIN;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
        CREATE ROLE service_role NOLOGIN BYPASSRLS;
      END IF;
    END
    $$;

    CREATE SCHEMA IF NOT EXISTS auth;
    CREATE TABLE IF NOT EXISTS auth.users (
      id uuid PRIMARY KEY,
      email text UNIQUE NOT NULL,
      raw_user_meta_data jsonb DEFAULT '{}'::jsonb
    );

    CREATE OR REPLACE FUNCTION auth.uid()
    RETURNS uuid
    LANGUAGE sql
    STABLE
    AS $$
      SELECT NULLIF((current_setting('request.jwt.claims', true)::jsonb ->> 'sub'), '')::uuid;
    $$;

    CREATE OR REPLACE FUNCTION auth.role()
    RETURNS text
    LANGUAGE sql
    STABLE
    AS $$
      SELECT COALESCE(NULLIF((current_setting('request.jwt.claims', true)::jsonb ->> 'role'), ''), 'anon');
    $$;

    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO anon, authenticated, service_role;
  `);

  // Run every migration in exact lexicographical order
  const migrationsDir = path.resolve(process.cwd(), 'supabase/migrations');
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  for (const file of migrationFiles) {
    const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    await db.exec(sql);
  }

  // Grant table/sequence/function privileges matching Supabase defaults
  await db.exec(`
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated, service_role;
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
  `);

  // Run draft seed
  const seedSql = fs.readFileSync(path.resolve(process.cwd(), 'supabase/seed.sql'), 'utf8');
  await db.exec(seedSql);

  // Create test users, institutions, delegations, and roles for RLS & constraint tests
  await db.exec(`
    INSERT INTO auth.users (id, email) VALUES
      ('${USER_A}', 'usera@example.test'),
      ('${USER_B}', 'userb@example.test'),
      ('${CAPTAIN_A}', 'captaina@example.test'),
      ('${CAPTAIN_B}', 'captainb@example.test'),
      ('${STAFF_WELFARE}', 'welfare@example.test'),
      ('${STAFF_ZONE}', 'zonestaff@example.test');

    INSERT INTO public.profiles (id, email, full_name) VALUES
      ('${USER_A}', 'usera@example.test', 'Test User A'),
      ('${USER_B}', 'userb@example.test', 'Test User B'),
      ('${CAPTAIN_A}', 'captaina@example.test', 'Captain A'),
      ('${CAPTAIN_B}', 'captainb@example.test', 'Captain B'),
      ('${STAFF_WELFARE}', 'welfare@example.test', 'Welfare Officer'),
      ('${STAFF_ZONE}', 'zonestaff@example.test', 'Zone Staff')
    ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;

    INSERT INTO public.role_assignments (user_id, role, reason, granted_by) VALUES
      ('${STAFF_WELFARE}', 'welfare_officer', 'Test setup', '${STAFF_WELFARE}'),
      ('${STAFF_ZONE}', 'zone_staff', 'Test setup', '${STAFF_WELFARE}');

    INSERT INTO public.institutions (id, slug, name, institution_type, verification_status, created_by) VALUES
      ('aaaaaaaa-0000-4000-8000-000000000001', 'inst-alpha', 'Alpha School', 'school', 'verified', '${CAPTAIN_A}'),
      ('bbbbbbbb-0000-4000-8000-000000000002', 'inst-beta', 'Beta College', 'college', 'verified', '${CAPTAIN_B}');

    INSERT INTO public.delegations (id, edition_id, institution_id, captain_profile_id, delegation_code, status) VALUES
      ('aaaaaaaa-1111-4000-8000-000000000001', '${EDITION_ID}', 'aaaaaaaa-0000-4000-8000-000000000001', '${CAPTAIN_A}', 'DEL-ALPHA-01', 'draft'),
      ('bbbbbbbb-1111-4000-8000-000000000002', '${EDITION_ID}', 'bbbbbbbb-0000-4000-8000-000000000002', '${CAPTAIN_B}', 'DEL-BETA-01', 'draft');

    INSERT INTO public.delegation_members (delegation_id, edition_id, profile_id, member_status) VALUES
      ('aaaaaaaa-1111-4000-8000-000000000001', '${EDITION_ID}', '${USER_A}', 'accepted'),
      ('bbbbbbbb-1111-4000-8000-000000000002', '${EDITION_ID}', '${USER_B}', 'accepted');

    INSERT INTO public.guardian_consents (profile_id, institution_id, guardian_name, guardian_phone, status) VALUES
      ('${USER_A}', 'aaaaaaaa-0000-4000-8000-000000000001', 'Guardian A', '9999990001', 'verified'),
      ('${USER_B}', 'bbbbbbbb-0000-4000-8000-000000000002', 'Guardian B', '9999990002', 'verified');

    INSERT INTO public.restricted_incidents (edition_id, severity, category, location_label, summary, reported_by) VALUES
      ('${EDITION_ID}', 'low', 'medical', 'First Aid Desk', 'Test restricted incident', '${STAFF_WELFARE}');
  `);
}, 30_000);

afterAll(async () => {
  if (db) {
    await db.close();
  }
});

describe('Supabase Migrations, Seed, RLS & Constraints (PostgreSQL)', () => {
  it('seeds all guide counts accurately in draft status', async () => {
    const counts = await db.query<{
      editions: number;
      flags: number;
      zones: number;
      story_panels: number;
      events: number;
      sessions: number;
      pass_prices: number;
      buckets: number;
      rubrics: number;
      stalls: number;
      volunteer_posts_sum: number;
      shifts: number;
      gates: number;
    }>(`
      SELECT
        (SELECT count(*)::int FROM public.festival_editions WHERE lifecycle_status = 'draft') AS editions,
        (SELECT count(*)::int FROM public.feature_flags) AS flags,
        (SELECT count(*)::int FROM public.zones) AS zones,
        (SELECT count(*)::int FROM public.story_panels) AS story_panels,
        (SELECT count(*)::int FROM public.events) AS events,
        (SELECT count(*)::int FROM public.event_sessions) AS sessions,
        (SELECT count(*)::int FROM public.pass_price_versions WHERE status = 'draft') AS pass_prices,
        (SELECT count(*)::int FROM public.capacity_buckets) AS buckets,
        (SELECT count(*)::int FROM public.rubric_versions) AS rubrics,
        (SELECT count(*)::int FROM public.stalls) AS stalls,
        (SELECT sum(posts_per_shift)::int FROM public.volunteer_posts) AS volunteer_posts_sum,
        (SELECT count(*)::int FROM public.shifts) AS shifts,
        (SELECT count(*)::int FROM public.launch_gates WHERE status = 'unapproved') AS gates;
    `);

    expect(counts.rows[0]).toEqual({
      editions: 1,
      flags: 6,
      zones: 6,
      story_panels: 6,
      events: 19,
      sessions: 48,
      pass_prices: 4,
      buckets: 18,
      rubrics: 7,
      stalls: 24,
      volunteer_posts_sum: 40,
      shifts: 4,
      gates: 7,
    });
  });

  it('denies anon access to draft records and restricted tables', async () => {
    await asRole('anon', null, async () => {
      const editions = await db.query('SELECT id FROM public.festival_editions;');
      const draftEvents = await db.query('SELECT id FROM public.events;');
      const draftPrices = await db.query('SELECT id FROM public.pass_price_versions;');
      const consents = await db.query('SELECT id FROM public.guardian_consents;');
      const incidents = await db.query('SELECT id FROM public.restricted_incidents;');
      const audit = await db.query('SELECT id FROM public.audit_log;');
      const zones = await db.query('SELECT id FROM public.zones;');
      const pubSponsors = await db.query('SELECT id FROM public.public_sponsors_view;');

      expect(editions.rows).toHaveLength(0);
      expect(draftEvents.rows).toHaveLength(0);
      expect(draftPrices.rows).toHaveLength(0);
      expect(consents.rows).toHaveLength(0);
      expect(incidents.rows).toHaveLength(0);
      expect(audit.rows).toHaveLength(0);
      expect(zones.rows).toHaveLength(6);
      expect(pubSponsors.rows).toHaveLength(0);
    });
  });

  it('enforces user A vs user B and captain cross-institution isolation', async () => {
    await asRole('authenticated', USER_A, async () => {
      const visibleProfiles = await db.query<{ id: string }>('SELECT id FROM public.profiles;');
      const visibleConsents = await db.query<{ profile_id: string }>('SELECT profile_id FROM public.guardian_consents;');
      expect(visibleProfiles.rows.map((r) => r.id)).toEqual([USER_A]);
      expect(visibleConsents.rows.map((r) => r.profile_id)).toEqual([USER_A]);
    });

    await asRole('authenticated', CAPTAIN_A, async () => {
      const delegations = await db.query<{ delegation_code: string }>('SELECT delegation_code FROM public.delegations;');
      const members = await db.query<{ profile_id: string }>('SELECT profile_id FROM public.delegation_members;');
      expect(delegations.rows.map((r) => r.delegation_code)).toEqual(['DEL-ALPHA-01']);
      expect(members.rows.map((r) => r.profile_id)).toEqual([USER_A]);
    });
  });

  it('scopes restricted_incidents strictly to welfare_officer/director/super_admin', async () => {
    await asRole('authenticated', STAFF_ZONE, async () => {
      const incidents = await db.query('SELECT id FROM public.restricted_incidents;');
      expect(incidents.rows).toHaveLength(0);
    });

    await asRole('authenticated', STAFF_WELFARE, async () => {
      const incidents = await db.query('SELECT id FROM public.restricted_incidents;');
      expect(incidents.rows).toHaveLength(1);
    });
  });

  it('rejects lowering capacity below committed + unexpired held count', async () => {
    const appRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, status)
      VALUES ('${EDITION_ID}', '${USER_A}', 'day', 'draft')
      RETURNING id;
    `);
    const appId = appRes.rows[0]!.id;

    const resRes = await db.query<{ id: string }>(`
      INSERT INTO public.reservations (edition_id, application_id, profile_id, status, expires_at)
      VALUES ('${EDITION_ID}', '${appId}', '${USER_A}', 'held', now() + interval '24 hours')
      RETURNING id;
    `);
    const resId = resRes.rows[0]!.id;

    const bucketRes = await db.query<{ id: string }>(`
      SELECT id FROM public.capacity_buckets WHERE bucket_key = 'event-valorant';
    `);
    const bucketId = bucketRes.rows[0]!.id;

    await db.query(`
      INSERT INTO public.reservation_items (reservation_id, capacity_bucket_id, quantity)
      VALUES ('${resId}', '${bucketId}', 2);
    `);

    await expect(
      db.query(`UPDATE public.capacity_buckets SET total_capacity = 1 WHERE id = '${bucketId}';`),
    ).rejects.toThrow(/cannot be set below committed count/i);
  });

  it('rejects illegal application status transitions while allowing valid ones and writes audit_log', async () => {
    const appRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, status)
      VALUES ('${EDITION_ID}', '${USER_B}', 'two_day', 'draft')
      RETURNING id;
    `);
    const appId = appRes.rows[0]!.id;

    // Illegal jump: draft -> confirmed
    await expect(
      db.query(`UPDATE public.applications SET status = 'confirmed' WHERE id = '${appId}';`),
    ).rejects.toThrow(/Illegal application status transition/i);

    // Legal transition: draft -> submitted
    await db.query(`UPDATE public.applications SET status = 'submitted' WHERE id = '${appId}';`);

    const auditRows = await db.query<{ action: string; table_name: string }>(`
      SELECT action, table_name FROM public.audit_log
      WHERE table_name = 'applications' AND record_id = '${appId}'
      ORDER BY created_at ASC;
    `);
    expect(auditRows.rows.map((r) => r.action)).toEqual(['INSERT', 'UPDATE']);
  });

  it('enforces uniqueness invariants and append-only ledger', async () => {
    // Cannot add USER_A to a second delegation in the same edition
    await expect(
      db.query(`
        INSERT INTO public.delegation_members (delegation_id, edition_id, profile_id, member_status)
        VALUES ('bbbbbbbb-1111-4000-8000-000000000002', '${EDITION_ID}', '${USER_A}', 'accepted');
      `),
    ).rejects.toThrow(/duplicate key/i);

    // Cannot create two active tickets for same person in same edition
    const appRes = await db.query<{ id: string }>(`
      SELECT id FROM public.applications WHERE applicant_profile_id = '${USER_A}' LIMIT 1;
    `);
    const appId = appRes.rows[0]!.id;

    await db.query(`
      INSERT INTO public.tickets (edition_id, profile_id, application_id, pass_type_id, ticket_code, token_hash, validity_dates, status)
      VALUES ('${EDITION_ID}', '${USER_A}', '${appId}', 'day', 'TKT-001', 'hash-001', ARRAY['2026-12-24'::date], 'issued');
    `);

    await expect(
      db.query(`
        INSERT INTO public.tickets (edition_id, profile_id, application_id, pass_type_id, ticket_code, token_hash, validity_dates, status)
        VALUES ('${EDITION_ID}', '${USER_A}', '${appId}', 'day', 'TKT-002', 'hash-002', ARRAY['2026-12-24'::date], 'active');
      `),
    ).rejects.toThrow(/duplicate key/i);

    // Ledger entries are append-only
    const ledgerRes = await db.query<{ id: string }>(`
      INSERT INTO public.ledger_entries (edition_id, entry_type, direction, amount_paise, reference_table, reference_id, description)
      VALUES ('${EDITION_ID}', 'deposit_liability', 'credit', 100000, 'stalls', '${EDITION_ID}', 'Test deposit liability')
      RETURNING id;
    `);
    await expect(
      db.query(`DELETE FROM public.ledger_entries WHERE id = '${ledgerRes.rows[0]!.id}';`),
    ).rejects.toThrow(/append-only/i);
  });

  it('enforces Postgres-backed rate limiter and records role/flag audit_log rows', async () => {
    const r1 = await db.query<{ allowed: boolean; remaining: number }>(
      `SELECT allowed, remaining FROM public.check_and_increment_rate_limit('otp:test-ip', 2, 300);`,
    );
    const r2 = await db.query<{ allowed: boolean; remaining: number }>(
      `SELECT allowed, remaining FROM public.check_and_increment_rate_limit('otp:test-ip', 2, 300);`,
    );
    const r3 = await db.query<{ allowed: boolean; remaining: number }>(
      `SELECT allowed, remaining FROM public.check_and_increment_rate_limit('otp:test-ip', 2, 300);`,
    );
    expect(r1.rows[0]?.allowed).toBe(true);
    expect(r2.rows[0]?.allowed).toBe(true);
    expect(r3.rows[0]?.allowed).toBe(false);

    // Role grant & flag change both write audit_log via DB triggers
    await db.query(`
      INSERT INTO public.role_assignments (user_id, role, reason, granted_by)
      VALUES ('${USER_A}', 'content_editor', 'Prompt 3 role grant audit test', '${STAFF_WELFARE}');
    `);
    await db.query(`
      UPDATE public.feature_flags
      SET enabled = true, updated_reason = 'Audit test toggle'
      WHERE key = 'public_results_enabled';
    `);

    const auditSummary = await db.query<{ table_name: string; action: string }>(`
      SELECT table_name, action FROM public.audit_log
      WHERE table_name IN ('role_assignments', 'feature_flags')
      ORDER BY created_at DESC;
    `);
    expect(auditSummary.rows.some((r) => r.table_name === 'role_assignments' && r.action === 'INSERT')).toBe(true);
    expect(auditSummary.rows.some((r) => r.table_name === 'feature_flags' && r.action === 'UPDATE')).toBe(true);
  });

  it('enforces user_itineraries isolation and content_editor CMS permissions', async () => {
    const sessRes = await db.query<{ id: string }>(`
      INSERT INTO public.event_sessions (edition_id, event_id, room_id, title, title_hi, session_kind, starts_at, ends_at, is_published)
      VALUES ('${EDITION_ID}', 'hackathon', 'forge-lab', 'Hackathon Check-in', 'हैकाथॉन चेक-इन', 'competition', '2026-12-24 10:00 Asia/Kolkata', '2026-12-24 12:00 Asia/Kolkata', true)
      RETURNING id;
    `);
    const sessId = sessRes.rows[0]!.id;

    await asRole('authenticated', USER_A, async () => {
      await db.query(`
        INSERT INTO public.user_itineraries (edition_id, profile_id, session_id)
        VALUES ('${EDITION_ID}', '${USER_A}', '${sessId}');
      `);
      const own = await db.query('SELECT id FROM public.user_itineraries;');
      expect(own.rows).toHaveLength(1);
    });

    await asRole('authenticated', USER_B, async () => {
      const other = await db.query('SELECT id FROM public.user_itineraries;');
      expect(other.rows).toHaveLength(0);
    });

    // USER_A was granted content_editor in the previous test
    await asRole('authenticated', USER_A, async () => {
      await db.query(`
        INSERT INTO public.faq (edition_id, category, locale, question, answer, sort_order, status)
        VALUES ('${EDITION_ID}', 'general', 'en', 'Editor FAQ Test', 'Verified by content_editor', 99, 'published');
      `);
      const faqs = await db.query(`SELECT question FROM public.faq WHERE question = 'Editor FAQ Test';`);
      expect(faqs.rows).toHaveLength(1);
    });
  });

  it('enforces create_hold invariants, draft versioning, last-slot 20x concurrency race, and waitlist release', async () => {
    // 1. Draft revision versioning + minor missing consent denial + Day Access + Ideathon denial
    const minorAppRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, chosen_dates, selected_events, reserved_common_events, status, draft_version)
      VALUES ('${EDITION_ID}', '${USER_A}', 'day', ARRAY['2026-12-24'::date], '{}', ARRAY['ideathon'], 'draft', 1)
      RETURNING id;
    `);
    const minorAppId = minorAppRes.rows[0]!.id;

    // Bump draft version -> records revision #2 automatically
    await db.query(`UPDATE public.applications SET draft_version = 2 WHERE id = '${minorAppId}';`);
    const revRes = await db.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM public.application_draft_revisions WHERE application_id = '${minorAppId}';`,
    );
    expect(revRes.rows[0]?.count).toBe(2);

    // Day Access + Ideathon denied
    const dayIdeathonHold = await db.query<{ res: { ok: boolean; error_code: string } }>(
      `SELECT public.create_hold('${minorAppId}') AS res;`,
    );
    expect(dayIdeathonHold.rows[0]?.res.ok).toBe(false);
    expect(dayIdeathonHold.rows[0]?.res.error_code).toBe('BOTH_DAYS_REQUIRED');

    // Missing verified guardian consent denied for minor (ensure USER_A is under-18 with pending consent)
    await db.exec(`
      INSERT INTO public.participant_profiles (profile_id, division, age_band, is_18_plus)
      VALUES ('${USER_A}', 'school', '14_17', false)
      ON CONFLICT (profile_id) DO UPDATE SET is_18_plus = false;
      UPDATE public.guardian_consents SET status = 'pending' WHERE profile_id = '${USER_A}';
      UPDATE public.applications
      SET pass_type_id = 'two_day', chosen_dates = ARRAY['2026-12-24'::date, '2026-12-25'::date], reserved_common_events = ARRAY['painting'], draft_version = 3
      WHERE id = '${minorAppId}';
    `);
    const unverifiedMinorHold = await db.query<{ res: { ok: boolean; error_code: string } }>(
      `SELECT public.create_hold('${minorAppId}') AS res;`,
    );
    expect(unverifiedMinorHold.rows[0]?.res.ok).toBe(false);
    expect(unverifiedMinorHold.rows[0]?.res.error_code).toBe('MISSING_CONSENT');

    // Verify minor consent -> check underage esports denial, then succeed on painting
    await db.exec(`
      UPDATE public.guardian_consents SET status = 'verified' WHERE profile_id = '${USER_A}';
      UPDATE public.feature_flags SET enabled = true WHERE key = 'esports_sales_enabled';
    `);
    const minorEsportsRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, chosen_dates, selected_events, status)
      VALUES ('${EDITION_ID}', '${USER_A}', 'competitor', ARRAY['2026-12-24'::date, '2026-12-25'::date], ARRAY['bgmi'], 'submitted')
      RETURNING id;
    `);
    const underageEsportsHold = await db.query<{ res: { ok: boolean; error_code: string } }>(
      `SELECT public.create_hold('${minorEsportsRes.rows[0]!.id}') AS res;`,
    );
    expect(underageEsportsHold.rows[0]?.res.ok).toBe(false);
    expect(underageEsportsHold.rows[0]?.res.error_code).toBe('UNDERAGE_ESPORTS');
    await db.query(`UPDATE public.feature_flags SET enabled = false WHERE key = 'esports_sales_enabled';`);

    // Delegation < 5 verified members denied institutional hold
    const smallDelegAppRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, delegation_id, pass_type_id, chosen_dates, status)
      VALUES ('${EDITION_ID}', '${CAPTAIN_A}', 'aaaaaaaa-1111-4000-8000-000000000001', 'two_day', ARRAY['2026-12-24'::date, '2026-12-25'::date], 'submitted')
      RETURNING id;
    `);
    const smallDelegHold = await db.query<{ res: { ok: boolean; error_code: string } }>(
      `SELECT public.create_hold('${smallDelegAppRes.rows[0]!.id}') AS res;`,
    );
    expect(smallDelegHold.rows[0]?.res.ok).toBe(false);
    expect(smallDelegHold.rows[0]?.res.error_code).toBe('DELEGATION_MIN_FIVE');

    // Verified minor Two-Day hold succeeds & consumes BOTH day buckets!
    const twoDayHold = await db.query<{ res: { ok: boolean } }>(
      `SELECT public.create_hold('${minorAppId}') AS res;`,
    );
    expect(twoDayHold.rows[0]?.res.ok).toBe(true);

    // Verify Two-Day consumed 1 place on BOTH 24 Dec & 25 Dec
    const dayBuckets = await db.query<{ target_date: string; committed_count: number }>(`
      SELECT target_date::text, committed_count FROM public.capacity_buckets
      WHERE edition_id = '${EDITION_ID}' AND bucket_type = 'day'
      ORDER BY target_date ASC;
    `);
    expect(dayBuckets.rows.map((r) => r.committed_count)).toEqual([1, 1]);

    // 2. Last-slot concurrent race: set event-robotics remaining capacity to 1 and run 20 concurrent create_hold calls!
    await db.query(`
      UPDATE public.capacity_buckets SET total_capacity = 1, committed_count = 0
      WHERE edition_id = '${EDITION_ID}' AND bucket_key = 'event-robotics';
    `);

    const raceAppIds: string[] = [];
    for (let i = 0; i < 20; i++) {
      const uid = crypto.randomUUID();
      await db.query(
        `INSERT INTO auth.users (id, email) VALUES ('${uid}', 'racer.${i}@jodhpur.edu.in');`,
      );
      await db.query(
        `INSERT INTO public.profiles (id, email, full_name) VALUES ('${uid}', 'racer.${i}@jodhpur.edu.in', 'Racer ${i}') ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;`,
      );
      await db.query(
        `INSERT INTO public.participant_profiles (profile_id, division, age_band, is_18_plus) VALUES ('${uid}', 'college', '18_plus', true);`,
      );
      const rApp = await db.query<{ id: string }>(`
        INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, chosen_dates, selected_events, status)
        VALUES ('${EDITION_ID}', '${uid}', 'competitor', ARRAY['2026-12-24'::date, '2026-12-25'::date], ARRAY['robotics'], 'submitted')
        RETURNING id;
      `);
      raceAppIds.push(rApp.rows[0]!.id);
    }

    const raceResults = await Promise.all(
      raceAppIds.map((id) =>
        db.query<{ res: { ok: boolean; waitlisted?: boolean; error_code?: string } }>(
          `SELECT public.create_hold('${id}') AS res;`,
        ),
      ),
    );

    const successes = raceResults.filter((r) => r.rows[0]?.res.ok === true);
    const waitlisted = raceResults.filter((r) => r.rows[0]?.res.waitlisted === true);
    expect(successes).toHaveLength(1);
    expect(waitlisted).toHaveLength(19);

    // 3. Hold expiry releases slot & promotes first waitlist entry to notified + queues outbox notice
    await db.query(`
      UPDATE public.reservations SET expires_at = now() - interval '1 minute'
      WHERE application_id = '${raceAppIds[0]}' OR status = 'held' AND application_id = ANY(ARRAY[${raceAppIds.map((id) => `'${id}'::uuid`).join(',')}]);
    `);
    const released = await db.query<{ cnt: number }>(`SELECT public.release_expired_holds() AS cnt;`);
    expect(released.rows[0]?.cnt).toBeGreaterThanOrEqual(1);

    const notifiedWl = await db.query<{ status: string }>(
      `SELECT status FROM public.waitlist_entries WHERE event_id = 'robotics' AND position_rank = 1;`,
    );
    expect(notifiedWl.rows[0]?.status).toBe('notified');

    const wlOutbox = await db.query<{ template_key: string }>(
      `SELECT template_key FROM public.message_outbox WHERE template_key = 'waitlist_offer';`,
    );
    expect(wlOutbox.rows.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces atomic fulfill_paid_order webhook idempotency, late-payment refund_pending, and maker/checker constraints', async () => {
    const buyerId = crypto.randomUUID();
    const checkerId = crypto.randomUUID();
    await db.exec(`
      INSERT INTO auth.users (id, email) VALUES
        ('${buyerId}', 'buyer.p8@jodhpur.edu.in'),
        ('${checkerId}', 'finance.checker@sinverse.in');
      INSERT INTO public.profiles (id, email, full_name) VALUES
        ('${buyerId}', 'buyer.p8@jodhpur.edu.in', 'Prompt8 Buyer'),
        ('${checkerId}', 'finance.checker@sinverse.in', 'Finance Checker')
      ON CONFLICT (id) DO UPDATE SET full_name = EXCLUDED.full_name;
      INSERT INTO public.participant_profiles (profile_id, division, age_band, is_18_plus)
      VALUES ('${buyerId}', 'college', '18_plus', true);
    `);

    const appRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, chosen_dates, selected_events, status)
      VALUES ('${EDITION_ID}', '${buyerId}', 'competitor', ARRAY['2026-12-24'::date, '2026-12-25'::date], ARRAY['ideathon'], 'submitted')
      RETURNING id;
    `);
    const appId = appRes.rows[0]!.id;

    // Hold via create_hold -> server price 39900 paise
    const holdRes = await db.query<{ res: { ok: boolean; reservation_id: string } }>(
      `SELECT public.create_hold('${appId}') AS res;`,
    );
    expect(holdRes.rows[0]?.res.ok).toBe(true);
    const resId = holdRes.rows[0]!.res.reservation_id;

    const orderRes = await db.query<{ id: string }>(`
      INSERT INTO public.orders (
        edition_id, buyer_profile_id, application_id, reservation_id, idempotency_key,
        currency, subtotal_paise, discount_paise, total_paise, payment_status, terms_version
      )
      VALUES (
        '${EDITION_ID}', '${buyerId}', '${appId}', '${resId}', 'idem_p8_test_1',
        'INR', 39900, 0, 39900, 'pending', 1
      )
      RETURNING id;
    `);
    const orderId = orderRes.rows[0]!.id;

    // Mismatched amount rejected cleanly
    const mismatch = await db.query<{ res: { ok: boolean; error_code: string } }>(`
      SELECT public.fulfill_paid_order(
        '${orderId}', 'razorpay', 'order_rzp_1', 'pay_rzp_bad', 'evt_bad_amt', 'order.paid',
        100, 'INR', 'hash_unused', 'SINV-2026-BAD', '{}'::jsonb
      ) AS res;
    `);
    expect(mismatch.rows[0]?.res.ok).toBe(false);
    expect(mismatch.rows[0]?.res.error_code).toBe('AMOUNT_MISMATCH');

    // Exact amount fulfills order, writes ledger, issues 1 ticket
    const fulfilled = await db.query<{ res: { ok: boolean; ticket_id: string } }>(`
      SELECT public.fulfill_paid_order(
        '${orderId}', 'razorpay', 'order_rzp_1', 'pay_rzp_ok', 'evt_ok_1', 'order.paid',
        39900, 'INR', 'sha256_opaque_token_hash_p8', 'SINV-2026-OK01', '{}'::jsonb
      ) AS res;
    `);
    expect(fulfilled.rows[0]?.res.ok).toBe(true);

    // Duplicate webhook event returns idempotent_duplicate without creating a second ticket
    const dup = await db.query<{ res: { ok: boolean; idempotent_duplicate: boolean } }>(`
      SELECT public.fulfill_paid_order(
        '${orderId}', 'razorpay', 'order_rzp_1', 'pay_rzp_ok', 'evt_ok_1', 'order.paid',
        39900, 'INR', 'sha256_opaque_token_hash_p8_dup', 'SINV-2026-OK02', '{}'::jsonb
      ) AS res;
    `);
    expect(dup.rows[0]?.res.ok).toBe(true);
    expect(dup.rows[0]?.res.idempotent_duplicate).toBe(true);

    const ticketsCount = await db.query<{ count: number }>(
      `SELECT count(*)::int AS count FROM public.tickets WHERE profile_id = '${buyerId}' AND status IN ('issued', 'active');`,
    );
    expect(ticketsCount.rows[0]?.count).toBe(1);

    // Maker/checker constraint: approving own refund request fails check constraint
    await expect(
      db.query(`
        INSERT INTO public.refunds (
          order_id, currency, amount_paise, reason, status, maker_checker_status, requested_by, approved_by
        )
        VALUES ('${orderId}', 'INR', 39900, 'self_approve_attempt', 'approved', 'approved', '${buyerId}', '${buyerId}');
      `),
    ).rejects.toThrow(/refunds_maker_checker_distinct_check/);

    // Distinct checker approval succeeds
    await db.query(`
      INSERT INTO public.refunds (
        order_id, currency, amount_paise, reason, status, maker_checker_status, requested_by, approved_by
      )
      VALUES ('${orderId}', 'INR', 39900, 'valid_checker', 'approved', 'approved', '${buyerId}', '${checkerId}');
    `);
  });

  it('enforces Doom Army shift/adult triggers, restricted emergency contacts, sponsor-bay locks, and public views', async () => {
    const minorVolRes = await db.query<{ id: string }>(`
      INSERT INTO public.volunteer_applications (
        edition_id, profile_id, full_name, email, phone, is_18_plus, status
      )
      VALUES ('${EDITION_ID}', '${USER_A}', 'Minor Volunteer', 'minor.vol@jodhpur.in', '9800011122', false, 'selected')
      RETURNING id;
    `);
    const minorVolId = minorVolRes.rows[0]!.id;

    // 1. Phone uniqueness dedupes repeat email/phone applications
    await expect(
      db.query(`
        INSERT INTO public.volunteer_applications (edition_id, full_name, email, phone, is_18_plus)
        VALUES ('${EDITION_ID}', 'Dup Phone', 'other.vol@jodhpur.in', '9800011122', true);
      `),
    ).rejects.toThrow();

    // 2. Adult-only volunteer post rejects under-18 assignment
    const shiftA = await db.query<{ id: string }>(
      `SELECT id FROM public.shifts WHERE edition_id = '${EDITION_ID}' AND shift_date = '2026-12-24' AND shift_code = 'A';`,
    );
    const shiftB = await db.query<{ id: string }>(
      `SELECT id FROM public.shifts WHERE edition_id = '${EDITION_ID}' AND shift_date = '2026-12-24' AND shift_code = 'B';`,
    );

    await expect(
      db.query(`
        INSERT INTO public.shift_assignments (shift_id, volunteer_application_id, post_id)
        VALUES ('${shiftA.rows[0]!.id}', '${minorVolId}', 'esports-rooms');
      `),
    ).rejects.toThrow(/ADULT_ONLY_POST/);

    // Non-adult post works for Shift A, then Shift B same day fails without override_reason
    await db.query(`
      INSERT INTO public.shift_assignments (shift_id, volunteer_application_id, post_id)
      VALUES ('${shiftA.rows[0]!.id}', '${minorVolId}', 'entry-scanning');
    `);
    await expect(
      db.query(`
        INSERT INTO public.shift_assignments (shift_id, volunteer_application_id, post_id)
        VALUES ('${shiftB.rows[0]!.id}', '${minorVolId}', 'info-accessibility');
      `),
    ).rejects.toThrow(/ONE_SHIFT_PER_DAY/);

    // 3. Emergency contact restricted RLS: USER_B cannot see USER_A emergency contact, welfare_officer can!
    await db.query(`
      INSERT INTO public.volunteer_emergency_contacts (volunteer_application_id, contact_name, relationship, contact_phone)
      VALUES ('${minorVolId}', 'Parent One', 'Mother', '9998887776');
    `);
    await asRole('authenticated', USER_B, async () => {
      const res = await db.query(`SELECT * FROM public.volunteer_emergency_contacts;`);
      expect(res.rows).toHaveLength(0);
    });
    await asRole('authenticated', STAFF_WELFARE, async () => {
      const res = await db.query(`SELECT * FROM public.volunteer_emergency_contacts;`);
      expect(res.rows).toHaveLength(1);
    });

    // 4. Sponsor bay protection: sponsor-01 cannot be allocated without sponsor_agreement_id
    const vApp = await db.query<{ id: string }>(`
      INSERT INTO public.vendor_applications (
        edition_id, applicant_profile_id, business_name, contact_name, contact_email, contact_phone,
        stall_type, products_summary, prohibited_goods_accepted, status, is_published
      )
      VALUES (
        '${EDITION_ID}', '${USER_A}', 'Thar Crafts', 'Ritu', 'ritu@crafts.in', '9811122233',
        'creator', 'Hand-painted postcards', true, 'approved', true
      )
      RETURNING id;
    `);
    const vAppId = vApp.rows[0]!.id;

    await expect(
      db.query(`
        INSERT INTO public.stall_allocations (stall_id, vendor_application_id)
        VALUES ('sponsor-01', '${vAppId}');
      `),
    ).rejects.toThrow(/SPONSOR_BAY_PROTECTED/);

    await db.query(`
      INSERT INTO public.stall_allocations (stall_id, vendor_application_id)
      VALUES ('creator-01', '${vAppId}');
    `);
    await asRole('anon', null, async () => {
      const mkt = await db.query(`SELECT * FROM public.public_marketplace_view;`);
      expect(mkt.rows).toHaveLength(1);
      expect(mkt.rows[0]).not.toHaveProperty('contact_email');
      expect(mkt.rows[0]).not.toHaveProperty('contact_phone');
    });

    // 5. public_sponsors_view hides unpublished & expired sponsors and omits contract/legal columns
    await db.exec(`
      INSERT INTO public.sponsors (id, edition_id, display_name, legal_name, tier, status, is_published, visibility_ends_at)
      VALUES
        ('1111aaaa-1111-4111-8111-111111111111', '${EDITION_ID}', 'Published Live Partner', 'Live Legal Pvt Ltd', 'community', 'published', true, now() + interval '30 days'),
        ('2222aaaa-2222-4222-8222-222222222222', '${EDITION_ID}', 'Expired Old Partner', 'Expired Legal Pvt Ltd', 'community', 'published', true, now() - interval '1 day'),
        ('3333aaaa-3333-4333-8333-333333333333', '${EDITION_ID}', 'Unpublished Draft Partner', 'Draft Legal Pvt Ltd', 'zone', 'signed', false, now() + interval '30 days');
    `);
    await asRole('anon', null, async () => {
      const pub = await db.query<{ display_name: string }>(`SELECT * FROM public.public_sponsors_view;`);
      expect(pub.rows.map((r) => r.display_name)).toEqual(['Published Live Partner']);
      expect(pub.rows[0]).not.toHaveProperty('legal_name');
      // Direct sponsors table read returns 0 rows to anon under RLS default-deny
      const directSponsors = await db.query(`SELECT legal_name FROM public.sponsors;`);
      expect(directSponsors.rows).toHaveLength(0);
    });
  });

  it('enforces process_checkin_scan capacity/duplicate/revoked stops, public_results_view RLS, and 30-day retention purge', async () => {
    const appRes = await db.query<{ id: string }>(`
      INSERT INTO public.applications (edition_id, applicant_profile_id, pass_type_id, chosen_dates, status)
      VALUES ('${EDITION_ID}', '${USER_B}', 'day', ARRAY['2026-12-24'::date], 'confirmed')
      RETURNING id;
    `);
    const ticketHash = 'a'.repeat(64);
    await db.query(`
      INSERT INTO public.tickets (
        edition_id, profile_id, application_id, pass_type_id, ticket_code, token_hash, validity_dates, status
      )
      VALUES (
        '${EDITION_ID}', '${USER_B}', '${appRes.rows[0]!.id}', 'day', 'SINV-2026-CHK1', '${ticketHash}', ARRAY['2026-12-24'::date], 'issued'
      );
    `);

    // Wrong date rejected
    const badDate = await db.query<{ res: { ok: boolean; denial_reason: string } }>(
      `SELECT public.process_checkin_scan('${ticketHash}', '2026-12-25', 'entry', null, 'lane_1', null, '${STAFF_ZONE}') AS res;`,
    );
    expect(badDate.rows[0]?.res.ok).toBe(false);
    expect(badDate.rows[0]?.res.denial_reason).toBe('INVALID_DATE_FOR_PASS');

    // Valid Day 1 entry succeeds & minimal PII returned
    const entryOk = await db.query<{ res: { ok: boolean; ticket_code: string; email?: string } }>(
      `SELECT public.process_checkin_scan('${ticketHash}', '2026-12-24', 'entry', null, 'lane_1', null, '${STAFF_ZONE}') AS res;`,
    );
    expect(entryOk.rows[0]?.res.ok).toBe(true);
    expect(entryOk.rows[0]?.res.ticket_code).toBe('SINV-2026-CHK1');
    expect(entryOk.rows[0]?.res.email).toBeUndefined();

    // Duplicate entry rejected
    const dupEntry = await db.query<{ res: { ok: boolean; denial_reason: string } }>(
      `SELECT public.process_checkin_scan('${ticketHash}', '2026-12-24', 'entry', null, 'lane_2', null, '${STAFF_ZONE}') AS res;`,
    );
    expect(dupEntry.rows[0]?.res.ok).toBe(false);
    expect(dupEntry.rows[0]?.res.denial_reason).toBe('ALREADY_INSIDE_DUPLICATE_SCAN');

    // Revoke ticket -> scan denied with TOKEN_REVOKED
    await db.query(`UPDATE public.tickets SET status = 'revoked' WHERE token_hash = '${ticketHash}';`);
    const revScan = await db.query<{ res: { ok: boolean; denial_reason: string } }>(
      `SELECT public.process_checkin_scan('${ticketHash}', '2026-12-24', 'exit', null, 'lane_1', null, '${STAFF_ZONE}') AS res;`,
    );
    expect(revScan.rows[0]?.res.ok).toBe(false);
    expect(revScan.rows[0]?.res.denial_reason).toBe('TOKEN_REVOKED');

    // Ensure flag starts false -> public_results_view hidden, then enabled -> visible
    await db.query(`UPDATE public.feature_flags SET enabled = false WHERE key = 'public_results_enabled';`);
    await db.query(`
      INSERT INTO public.results (
        idempotency_key, edition_id, event_id, division_id, institution_id, rank, final_score,
        is_published, signed_off_by, signed_off_at, consent_published, participant_display_name
      )
      VALUES (
        'res_p10_1', '${EDITION_ID}', 'hackathon', 'college', 'aaaaaaaa-0000-4000-8000-000000000001',
        1, 96, true, '${STAFF_WELFARE}', now(), true, 'Published Winner Team'
      );
    `);
    await asRole('anon', null, async () => {
      const hidden = await db.query(`SELECT * FROM public.public_results_view;`);
      expect(hidden.rows).toHaveLength(0);
    });
    await db.query(`UPDATE public.feature_flags SET enabled = true WHERE key = 'public_results_enabled';`);
    await asRole('anon', null, async () => {
      const shown = await db.query<{ participant_display_name: string }>(`SELECT * FROM public.public_results_view;`);
      expect(shown.rows).toHaveLength(1);
      expect(shown.rows[0]?.participant_display_name).toBe('Published Winner Team');
    });

    // Retention purge executes cleanly
    const purged = await db.query<{ cnt: number }>(`SELECT public.purge_expired_contact_exports() AS cnt;`);
    expect(typeof purged.rows[0]?.cnt).toBe('number');
  });

  it('executes reversible rollback cleanly', async () => {
    const rollbackSql = fs.readFileSync(
      path.resolve(process.cwd(), 'supabase/rollbacks/00_rollback_all.sql'),
      'utf8',
    );
    await db.exec(rollbackSql);
    const remaining = await db.query<{ count: number }>(`
      SELECT count(*)::int AS count FROM information_schema.tables
      WHERE table_schema = 'public';
    `);
    expect(remaining.rows[0]?.count).toBe(0);
  });
});
