# SINVERSE DOOMSDAY — Offline Gate Scanner & Fallback Runbook

1. **Before Loss of Connectivity**
   - Only `registration`, `director`, or `super_admin` exports the minimized AES-256-GCM encrypted & HMAC-SHA256 signed offline roster (`{ tokenHash -> status, validityDates, accessClass }`) with 12-hour TTL into IndexedDB. Zero participant phone numbers or emails leave the server.
2. **During Internet Outage**
   - Staff toggle **Offline Queue Mode** in `/check-in`. Scans continue queuing locally in IndexedDB (`sinverse_checkin_offline_v1`).
   - Camera uses native `BarcodeDetector` when supported and falls back to `@zxing/browser`.
3. **Reconnect & Conflict Review**
   - Tap **Reconcile Queued Scans** once online. Duplicate entries, revoked credentials, or over-capacity scans land in the **Conflict Review Queue** for Exceptions Desk adjudication.
4. **Total Device / Network Failure**
   - Every lane maintains printed fallback lists (`Export Printed Fallback CSV` / `Print Manual Sheet`) stamped prior to opening.
