# CLAUDE.md — SINVERSE DOOMSDAY: THE LAST PROTOCOL

Authoritative engineering guide for the **SINVERSE DOOMSDAY — THE LAST PROTOCOL** web platform (24–25 December 2026, Jodhpur · organised by **SIN School of AI**).

Read `docs/skills/web-experience.SKILL.md` (data, rules, security, legal, UX) and `docs/skills/brand-kit.SKILL.md` (visuals, tokens, type, motion, components, copy) before making changes.
- On **visuals & UI**, `brand-kit.SKILL.md` wins.
- On **data, rules, security & legal**, `web-experience.SKILL.md` wins.
- `docs/source/SINVERSE_DOOMSDAY_Final_Complete_Guide_28Nov2026.pdf` overrides the deck (`SINVERSE_DOOMSDAY_Complete_16x9_Final.pptx`) wherever they differ.

---

## Non-Negotiables

1. **IP Guardrails (Strict):**
   - Never use Marvel/Disney/MCU logos, Avengers "A", film fonts, Doctor Doom mask/armour, Infinity Stones/six-gem gauntlet imagery, Tesseract, Mjolnir, shields, Wakandan script, Sling Rings, film stills, soundtracks, or clips.
   - Zone & pass franchise aliases (`Wakanda`, `Kamar-Taj`, `Sakaar`, `Nidavellir`, `Asgard`, `Knowhere`; `S.H.I.E.L.D. Day`, `Bifrost Two-Day`, `Avenger Competitor`, `Infinity Multi-Event`) are **pending legal clearance**. Always read labels from `lib/config/zones.ts` and `lib/config/passes.ts` (and DB once seeded), keep `franchise_names_enabled=false` by default, and always display the discipline label beside every zone name.
   - Public copy says **"comic and pop-culture zone"**, never "Comic Con".
   - Footer & About carry the independence disclaimer: *"An independent festival by SIN School of AI. Not affiliated with Marvel, Disney, Comic Con India or any game publisher."*

2. **No Fake Data:**
   - No fake registrations, counters, sponsors, prizes, venues, or testimonials.
   - Dates/venue remain explicitly marked **proposed / venue to be announced** until director approval & evidence are recorded.
   - Prizes display `"To be announced"` unless a confirmed funded amount is published.

3. **Fail-Closed Feature Flags:**
   - Default all commercial/unapproved gates to `false`: `paid_sales_enabled`, `volunteer_web_intake_enabled`, `esports_sales_enabled`, `public_results_enabled`, `franchise_names_enabled`. Only `immersive_enabled` defaults `true`.
   - Enforce gates server-side (and in DB/RLS), never merely by hiding UI buttons.

4. **Logo & Colour Rules:**
   - Preserve supplied brand assets in `public/brand/` byte-for-byte (`sinverse-lockup.png`, `sin-school-of-ai.png`, `sin-technologies.png`, `s-monogram.jpg`). Never redraw, recolour, crop, stretch, or add effects.
   - Enforce minimum sizes (lockup ≥ 160px, monogram ≥ 24px), clear space, and a dark plate behind the lockup on light backgrounds.
   - Keep **SIN School of AI** badge visible on every screen. Keep `--sin-tech-gradient` strictly in the footer / parent badge.
   - Keep red ≤ 5% of viewport (SIN identity, Null Engine threats, real errors only).
   - Every text/background pair must meet WCAG 2.2 AA (`tests/contrast.test.ts` enforces this).

5. **Typography & Motion:**
   - **Cinzel** is strictly for feature titles / headings in ALL CAPS (`0.18em–0.32em` tracking). Never use Cinzel for body copy, forms, tables, or rules.
   - **Inter** for all UI, operational text, and prices (`₹` + `Intl.NumberFormat('en-IN')`).
   - **JetBrains Mono** for HUD, countdowns, codes, and ticket IDs.
   - **Noto Sans Devanagari** (Hindi UI) & **Tiro Devanagari Hindi** (Hindi display).
   - Respect `prefers-reduced-motion` (150ms fade fallback, no camera motion/flashes) and provide an explicit Lite quality mode. Audio is **muted by default**.

6. **2D Parity:**
   - Every function (browse, schedule, passes, register, dashboard, results) must work completely in 2D without WebGL and with JavaScript disabled on core public pages.

7. **Timezones & Money:**
   - Store all timestamps in **UTC** (`timestamptz`). Display all festival times in **Asia/Kolkata (IST)** via `lib/config/time.ts`.
   - Store all money as **integer paise** (`INR`). Never use floating-point currency math.

8. **Server Is Source of Truth:**
   - Server calculates all prices, entitlements, clashes, capacity locks, and statuses. Never trust client-supplied prices, roles, or approval flags.
   - Never import `SUPABASE_SERVICE_ROLE_KEY` into client code.

---

## Commands

```bash
pnpm dev            # Next.js development server
pnpm build          # Production build
pnpm start          # Production server
pnpm typecheck      # TypeScript strict check (tsc --noEmit)
pnpm lint           # ESLint
pnpm format:check   # Prettier check
pnpm test:i18n      # Verify EN/HI message key parity
pnpm test:unit      # Vitest unit & contrast tests
pnpm test:e2e       # Playwright smoke & axe accessibility tests
pnpm check          # Run typecheck, lint, i18n, and unit tests
```

---

## Folder Map

```
app/
  (public)/         Public SSR/SSG festival routes & homepage
  (auth)/           Login, callback, logout, account, onboarding
  dashboard/        Participant command center
  admin/            Staff command center
  api/              Route handlers & webhooks
  dev/kit/          Dev-only UI kit showcase
components/
  ui/               Design system primitives & Logo
  layout/           AppShell, Header, Footer, SkipLink, HUD
  world/            3D scenes & progressive WebGL canvas (Prompt 5+)
  registration/     Booking, delegation & form flows (Prompt 7+)
lib/
  config/           Flags, zones, passes, motion, time, brand
  domain/           Pure domain logic (clash, pricing, eligibility)
  payments/         Payment provider adapters & webhook verification
  server/           Server-only Supabase, authz, rate-limiting
messages/           en.json, hi.json (next-intl)
public/
  brand/            Immutable brand PNG/JPG logos
  worlds/           3D assets & posters
supabase/
  migrations/       Domain-split SQL migrations & RLS
tests/              Vitest unit/contrast tests & Playwright E2E/axe tests
docs/               skills/, source/, blockers.md, perf.md
```
