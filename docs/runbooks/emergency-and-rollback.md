# SINVERSE DOOMSDAY — Emergency Pause, External Ticketing Rollback & Retention SOP

1. **Emergency Stop / Venue Notice**
   - Director/Super Admin sets `emergencyNoticeActive = true` with plain factual instructions on `/admin`.
   - The public `[OFFICIAL NOTICE]` banner renders directly inside `app/layout.tsx` outside all CSS/3D/GSAP animations and never reveals welfare incident details.
2. **Rollback to Approved External Ticketing / Manual Controlled Roster**
   - If critical payment or scanner checks fail before doors: toggle `paid_sales_enabled = false`, freeze `/checkout`, export verified `'held'` / `'confirmed'` application rosters from `/admin/registrations` (`audit_log` recorded), and switch `/check-in` to printed fallback checklists.
3. **Staging Backup & Restore Drill SOP**
   - Automated Postgres WAL/daily snapshots enabled in Supabase. Drill procedure: restore latest snapshot to isolated branch DB, run `vitest run tests/db-rls.test.ts` and `SELECT count(*) FROM public.ledger_entries` parity verification.
4. **30-Day Post-Reconciliation Purge & Archive Mode**
   - After final settlement & reconciliation (`isArchiveMode = true` on `/admin`), run **Run 30-Day Contact Export Purge** (`public.purge_expired_contact_exports()`) to erase temporary interest contacts older than 30 days while retaining immutable financial ledger, orders, refunds, and verified certificate records.
