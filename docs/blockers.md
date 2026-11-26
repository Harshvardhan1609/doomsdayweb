# Blockers & Open Approvals

## 1. Brand Assets
- **`s-monogram` file format & alpha channel:** The supplied monogram (`media_1795698276320_e7b99642.jpg`, 1024×1024) was delivered as a `.jpg` on an opaque black background rather than a transparent `.png`. Per the byte-for-byte preservation rule, it was copied unmodified to `public/brand/s-monogram.jpg` and mounted on obsidian plates; app icons (`app/icon.png`, `app/apple-icon.png`) were scaled onto `#07120E` obsidian plates.
  - **TODO:** Supply a transparent-background `s-monogram.png` when available so floating/overlay uses can render without a square black plate.

## 2. Database & Local Stack Tooling
- **Docker / local Supabase stack (`supabase start`):** Docker Desktop and `psql` are not installed on this Windows workstation, so the local Docker-based Supabase stack (`supabase db reset` / `supabase gen types typescript --local`) could not be started here.
- **Remote project linking (`supabase link` / `supabase db push`):** Linked project `qdufelelcdobeaqbdedb` has URL, anon key, and service-role key configured in `.env.local`, and its 7 storage buckets are provisioned via the Storage API, but pushing SQL DDL migrations requires `SUPABASE_ACCESS_TOKEN` (from `supabase login`) and the Postgres database password.
- **Mitigation verified in repo:** All 10 SQL migrations, `supabase/seed.sql`, RLS policies, triggers, constraints, and `supabase/rollbacks/00_rollback_all.sql` were executed from zero and verified against real PostgreSQL (via `@electric-sql/pglite` 0.6.0 in `tests/db-rls.test.ts`). Once `SUPABASE_ACCESS_TOKEN` + DB password (or Docker) are provided, run `pnpm exec supabase link --project-ref qdufelelcdobeaqbdedb && pnpm exec supabase db push && pnpm db:types`.

## 3. Launch Gates & Commercial Approvals (Per `web-experience.SKILL.md` §17, §22)
- Venue campus in Jodhpur is unconfirmed (outreach candidates only; Lachoo and JIET excluded).
- Legal merchant entity, GST treatment, and payment gateway credentials are not yet configured.
- Publisher permissions for BGMI and VALORANT remain pending (`esports_sales_enabled=false`).
- Franchise zone/pass aliases (`Wakanda`, `Kamar-Taj`, `Sakaar`, `Nidavellir`, `Asgard`, `Knowhere`, `S.H.I.E.L.D.`, `Bifrost`, `Avenger`, `Infinity`) remain disabled (`franchise_names_enabled=false`) pending legal clearance.
- Sponsor and prize pools remain unconfirmed (`paid_sales_enabled=false`, `public_results_enabled=false`).
- Note on guide deadlines: Guide pp. 4, 17, 22 mark the 24 Nov host/funding target as overdue at the 25 Nov update; `launch_gates` rows are seeded as `unapproved`.
