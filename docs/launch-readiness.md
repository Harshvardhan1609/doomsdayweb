# SINVERSE DOOMSDAY — Launch Readiness Matrix (Prompt 10 Sign-Off)

**Edition:** SINVERSE DOOMSDAY — THE LAST PROTOCOL (24–25 December 2026, Jodhpur · Organised by SIN School of AI)
**Status:** Staging/Engineering Complete — **Blocked from Production Launch & Paid Sales** pending listed Director / Legal / Merchant approvals.

---

## 1. Automated Verification Summary (Observed Runs)
| Check | Scope | Outcome |
|---|---|---|
| `pnpm typecheck` | Strict TypeScript (`tsc --noEmit`) | **PASS** (0 errors) |
| `pnpm lint` | ESLint across all routes/components/libs | **PASS** (0 errors, 3 existing warnings) |
| `pnpm test:i18n` | `messages/en.json` & `messages/hi.json` parity (`114` keys) | **PASS** |
| `pnpm check:3d` | `public/worlds/manifest.json` initial 3D payload budgets (`0 B / 3.0 MB mobile`, `0 B / 6.0 MB desktop`) | **PASS** |
| `pnpm test:unit` | `vitest run` (10 files, 44 tests incl. PGlite SQL/RLS/Triggers, Clash, Payments, Ops, Check-in, Judging) | **PASS** (10/10 files, 44/44 tests) |
| `pnpm audit --prod` | Production dependency vulnerability audit | **PASS** (0 known vulnerabilities) |
| Secrets Scan | Static scan for `rzp_live_`, `sk_live_`, `BEGIN PRIVATE KEY` across `lib/`, `components/`, `app/` | **PASS** (no hardcoded secrets; env guards only) |
| `pnpm build` | Next.js 16.4.6 production Turbopack build | **PASS** (17/17 static pages + dynamic SSR routes) |
| `pnpm test:e2e --workers=1` | 18 Chromium Playwright + WCAG 2.2 AA Axe E2E specs (Prompts 1–10) | **PASS** (18/18 passed in 2.0m, 0 serious/critical Axe issues) |

---

## 2. `web-experience §19` Complete Acceptance Matrix

### A. Public Experience
| Matrix Item | Status | Evidence / Measurement | Blocker Owner (if blocked) |
|---|---|---|---|
| Logo integrity, no franchise/MCU copy or forbidden assets | **PASS** | `tests/e2e/home.spec.ts`, `tests/contrast.test.ts`, `tests/e2e/prompt4-public-cms.spec.ts` | — |
| All 19 competition/common events, 6 zones, 48 sessions rendered SSR without JS | **PASS** | `tests/e2e/home.spec.ts`, `tests/e2e/prompt4-public-cms.spec.ts` | — |
| Esports kept on permission hold (no paid checkout) | **PASS** | `tests/e2e/prompt4-public-cms.spec.ts`, `tests/db-rls.test.ts` (`ESPORTS_PERMISSION_HOLD`) | Legal/Publisher clearance (`competition_lead` / `director`) |
| Published-only sponsors; contract/legal fields excluded from public view | **PASS** | `public_sponsors_view`, `tests/db-rls.test.ts`, `tests/ops-modules.test.ts`, `tests/e2e/prompt9-ops.spec.ts` | Director / `sponsor_vendor_manager` sign-off per real sponsor |
| Direct URL access to `/live`, `/results`, `/verify/[id]`, `/marketplace`, `/doom-army/apply` | **PASS** | `tests/e2e/prompt9-ops.spec.ts`, `tests/e2e/prompt10-final.spec.ts` | — |
| Keyboard navigation, reduced motion Lite mode, EN/HI parity | **PASS** | `tests/e2e/home.spec.ts`, `tests/e2e/prompt5-webgl-engine.spec.ts`, `scripts/check-i18n.mjs` | — |

### B. Registration & Postgres Invariants
| Matrix Item | Status | Evidence | Blocker Owner |
|---|---|---|---|
| Draft -> Submit -> Hold -> Waitlist transitions & audit_log | **PASS** | `tests/db-rls.test.ts`, `tests/e2e/prompt7-registration.spec.ts` | — |
| User A vs User B isolation & captain cross-institution isolation | **PASS** | `tests/db-rls.test.ts`, `tests/authz-and-security.test.ts`, `tests/e2e/prompt7-registration.spec.ts` | — |
| Fewer than 5 delegates denied institutional rate; min-5 verified across delegations | **PASS** | `tests/db-rls.test.ts` (`DELEGATION_MIN_FIVE`), `create_hold` RPC | — |
| Underage esports blocked; missing minor consent blocked; Day pass + Ideathon blocked | **PASS** | `tests/db-rls.test.ts` (`UNDERAGE_ESPORTS`, `MISSING_CONSENT`, `BOTH_DAYS_REQUIRED`) | — |
| Clash Engine (20m reporting, 10m transition, finals, reserves) | **PASS** | `tests/clash-engine.test.ts` (4/4), `tests/e2e/prompt7-registration.spec.ts` | — |
| 20x concurrency last-slot race yields 1 hold + 19 waitlisted & expiry release | **PASS** | `tests/db-rls.test.ts` (20-concurrent `create_hold` + `release_expired_holds()`) | — |
| Remote staging Supabase schema push (`000100`–`001600`) | **BLOCKED** | Validated in PGlite (`tests/db-rls.test.ts`); remote DB push awaits Docker/DB password | Platform Ops / Super Admin |

### C. Payments & Ticketing
| Matrix Item | Status | Evidence | Blocker Owner |
|---|---|---|---|
| Paid checkout blocked server-side unless `paid_sales_enabled` + 5 launch gates approved | **PASS** | `lib/payments/gates.ts`, `tests/payments-and-tickets.test.ts`, `tests/e2e/prompt8-payments.spec.ts` | Director (`venue`, `legal_merchant_entity`, `approved_prices`, `refund_terms`, `refund_funding`) |
| Live Razorpay keys rejected outside prod; raw HMAC-SHA256 webhook verification (`timingSafeEqual`) | **PASS** | `lib/payments/razorpay.ts`, `app/api/webhooks/razorpay/route.ts`, `tests/payments-and-tickets.test.ts` | Finance / Director (test/live Razorpay merchant keys) |
| Duplicate webhooks idempotent; mismatched amounts rejected; late expired hold -> `refund_pending` without overselling | **PASS** | `fulfill_paid_order` SQL RPC, `tests/db-rls.test.ts`, `tests/payments-and-tickets.test.ts` | — |
| Opaque 128-bit `sinv1:<token>` QR (`token_hash` only in DB), 1 active ticket/person/edition | **PASS** | `lib/domain/tickets.ts`, `tickets_one_active_per_person_edition_idx`, `tests/payments-and-tickets.test.ts` | — |
| Upgrade/Transfer revokes old QR; 2-person Maker/Checker refunds | **PASS** | `refunds_maker_checker_distinct_check`, `tests/db-rls.test.ts`, `tests/payments-and-tickets.test.ts` | — |
| GST / Tax Invoice PDF generation | **BLOCKED** | Explicitly blocked in `/admin/finance` | Accountant / Legal (`PAN/GSTIN & SAC rate confirmation`) |

### D. Check-in, Volunteers, Marketplace, Competition Ops & Stage
| Matrix Item | Status | Evidence | Blocker Owner |
|---|---|---|---|
| `/check-in` camera (`BarcodeDetector` + `@zxing/browser` fallback) + manual lookup + minimal PII | **PASS** | `components/checkin/GateCheckinScanner.tsx`, `process_checkin_scan`, `tests/event-day-and-hardening.test.ts`, `tests/db-rls.test.ts` | — |
| Entry/exit/supervised re-entry/room scan, 4+2 lane selector, occupancy stop, printed fallback CSV | **PASS** | `tests/event-day-and-hardening.test.ts`, `tests/db-rls.test.ts`, `tests/e2e/prompt10-final.spec.ts` | — |
| Encrypted + HMAC-signed IndexedDB offline roster + conflict reconciliation queue | **PASS** | `exportEncryptedMinimizedOfflineRoster`, `decryptOfflineRosterBundle`, `tests/event-day-and-hardening.test.ts` | — |
| Offline throughput (`720/hr`) load rehearsal & real mid-range device FPS measurement | **BLOCKED** | k6 script ready at `tests/k6/load-targets.js`; not yet executed against live multi-node staging or physical phones | QA / Staging Ops Lead |
| Doom Army email CSV dedupe, under-18 flag, adult-only shift trigger, private resumes, `/verify/[id]` certs | **PASS** | `tests/ops-modules.test.ts`, `tests/db-rls.test.ts`, `tests/e2e/prompt9-ops.spec.ts` | Director (`volunteer_web_intake_enabled`) |
| Marketplace 24 bays, sponsor-bay lock, `₹1,000` deposit liability, unapproved vendor isolation | **PASS** | `prevent_sponsor_bay_sale()`, `public_marketplace_view`, `tests/ops-modules.test.ts`, `tests/db-rls.test.ts`, `tests/e2e/prompt9-ops.spec.ts` | `sponsor_vendor_manager` / Director (vendor agreements) |
| Judging conflict auto-recusal, 25 Dec 13:00 IST hackathon cutoff, 10/6/3 standings, `/live` + fallback | **PASS** | `tests/event-day-and-hardening.test.ts`, `tests/db-rls.test.ts`, `tests/e2e/prompt10-final.spec.ts` | — |

---

## 3. `brand-kit §18` Checklist
- [x] Logos untouched (`public/brand/` byte-for-byte), SINVERSE lockup primary & SIN School of AI visible (`tests/e2e/home.spec.ts`).
- [x] Strictly brand palette tokens; red `<= 5%`; WCAG 2.2 AA contrast verified via Vitest (`tests/contrast.test.ts`) & Axe across public + admin pages.
- [x] Cinzel headings (ALL CAPS display), Inter operational UI, JetBrains Mono timers/ticket codes, Devanagari fonts on Hindi (`tests/e2e/prompt4-public-cms.spec.ts`).
- [x] No franchise logos/characters/gems/audio (`tests/e2e/home.spec.ts`).
- [x] Zone/tier labels config-driven with discipline labels (`lib/config/zones.ts`, `lib/config/passes.ts`).
- [x] Booking path works cleanly in 2D without WebGL & `prefers-reduced-motion` Lite mode tested (`tests/e2e/prompt5-webgl-engine.spec.ts`, `tests/e2e/prompt6-storyboard.spec.ts`).
- [x] Bilingual EN/HI keys verified across 114 message keys (`scripts/check-i18n.mjs`).

---

## 4. Remaining Human Approvals Required Before Go-Live
1. **Director Launch Gates (5 pre-paid gates):** Venue MoU/safety clearance, Legal Merchant KYC, Approved Pass Pricing/Rulebooks, Refund Terms sign-off, Refund Float verification.
2. **7 Dec Full-Size Gate Check:** Confirm `₹3,00,000` cleared sponsorship + `₹1,40,250` ticket receipts + `₹50,000` stall advances.
3. **Production Keys & Database Push:** Provision production Razorpay keys/webhook secret (in prod vault only), push SQL migrations `000100`–`001600`, verify staging backup/restore drill & Lighthouse/k6 run on staging URL.
4. **Accountant Sign-Off:** Confirm GSTIN/PAN & SAC tax rate before enabling Tax Invoice PDFs.
