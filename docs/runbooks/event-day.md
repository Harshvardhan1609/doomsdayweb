# SINVERSE DOOMSDAY — Event-Day Operations Runbook

1. **Pre-Door Checks (07:30 IST, 24 & 25 Dec 2026)**
   - Verify 40 volunteer posts across Shift A (`08:30–14:30 IST`) via `/admin/volunteers`.
   - Registration Lead exports encrypted + HMAC-signed offline gate roster (`/check-in` -> `Sync Encrypted Offline Roster`) on all 6 check-in tablets (4 primary lanes + Exceptions Desk + Accessibility/Faculty Lane).
   - Confirm main-stage projector is pointing to `/live` and printed City Map fallback boards are staged backstage (`/live?fallback=print`).

2. **Mid-Day Handover (14:00–14:30 IST)**
   - Shift A leads hand off lane devices, incident notes, and radio channels to Shift B leads (`volunteer_attendance.handover_notes`).
   - Run `/api/dashboard` occupancy sanity check against manual doorway clickers.

3. **Competition Deadlines & Appeals**
   - **Hackathon:** Closes strictly at **25 Dec 13:00 IST**. Network failure submissions are logged before deadline by competition desk staff (`deskLoggedOffline = true`).
   - **Appeals:** 30-minute procedural window per round decided exclusively by non-conflicted `competition_lead`.
   - **Awards:** Stage host on `/live` reads exclusively from signed-off published `results` (`consent_published = true`). Delayed categories announce delay honestly.
