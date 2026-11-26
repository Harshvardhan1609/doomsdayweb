---
name: sinverse-doomsday-brand-kit
description: Brand design kit and UI/UX system for the SINVERSE DOOMSDAY 3D web app and event. Use for any screen, component, 3D scene, pass, motion or copy for SINVERSE or The Last Protocol.
---

# SINVERSE DOOMSDAY — Brand Design Kit (Web App Edition)

Owner: SIN School of AI, a wing of SIN Education and Technology Pvt. Ltd. (SIN Technologies), Jodhpur.
Event: SINVERSE DOOMSDAY — THE LAST PROTOCOL. 24–25 December 2026, Jodhpur.
Product: a heavy, immersive 3D web application (WebGL / Three.js / R3F) that sells passes, runs the story, shows zones, schedules, live scoreboard and the city-map reveal.

Use this skill before designing or coding ANY screen, component, 3D scene, animation, pass, social asset or microcopy for SINVERSE. Every output must pass the checklist at the end.

---

## 1. Brand essence

- **Proposition:** The Last Protocol. Build the future. Defend your world.
- **Story:** A fictional intelligence, the **Null Engine**, is deleting the creative worlds of SINVERSE. It offers to keep one "perfect" Jodhpur by erasing every other possible future. Young creators have two days to restore six systems — invention, ideas, strategy, machines, expression, imagination. Every zone adds a panel to one shared **Jodhpur city map**. Day 1 ends with one blank panel surviving the blackout. Day 2 finale unfolds the completed map and activates the Last Protocol.
- **Feeling:** cathedral-scale dread turning into collective hope. Monumental, sacred, cinematic — never cartoonish, never neon-cyberpunk.
- **Hero image:** the **empty throne** in a ruined gothic hall, shafts of window light, dust in the air, emerald glow, wet obsidian floor reflections.
- **Personality words:** monumental, mysterious, disciplined, youthful, Jodhpur-proud.

## 2. IP guardrails (non-negotiable)

The event is *inspired by* the multiverse-crisis genre. It is NOT a Marvel or Disney property and must never look like one.

Never use or imitate:
- Marvel / Avengers / MCU logos, the Avengers "A", film title treatments or franchise fonts.
- Doctor Doom (mask, cloak, armour silhouette), any Marvel character, costume, or likeness.
- Infinity Stones / gauntlet imagery (six coloured gems in a set), Tesseract, Mjolnir, shields, Wakandan script, Sling Ring portals, or any signature prop.
- Film stills, trailers, soundtracks, sound logos, posters or character merchandise.
- Taglines or copy implying an official movie promotion, screening or Comic Con India partnership.

Rules:
- Story antagonist is always the **Null Engine** (original). Characters, music and narration are original.
- Zone names currently borrowed from MCU locations (Wakanda, Kamar-Taj, Sakaar, Nidavellir, Asgard, Knowhere) and pass names (S.H.I.E.L.D., Avenger) are **pending legal clearance**. In code, store them as config strings (`zone.displayName`) and always show the **discipline label** beside them, so they can be swapped to original names without a redesign. Fallback original names: Forge (Invention), Sanctum (Ideas), Arena (Gaming), Foundry (Machines), Citadel (Culture), Bazaar (Fandom).
- Public copy says "comic and pop-culture zone", not "Comic Con".
- A disclaimer does not make copied art acceptable. If a generated image resembles a protected character or prop, regenerate it.

## 3. Logo system

Preserve all supplied logos exactly as received. Never redraw, recolour, stretch, add effects or re-type them.

| Asset | Use |
|---|---|
| SINVERSE DOOMSDAY lockup (emerald stained-glass letters + red SIN School of AI badge on top) | Primary event logo: hero, loader, passes, OG images |
| Emerald stained-glass "S" monogram | App icon, favicon, loader glyph, watermark, avatar, 3D floating emblem |
| SIN School of AI badge (red #8B0000 field, white heraldic lions) | Organiser mark in header and footer |
| SIN Technologies badge (black field, violet→red→orange border) | Parent company credit in footer, sponsor/legal pages only |

- **Clear space:** height of the "S" stroke width ×2 on all sides.
- **Minimum size:** lockup 160 px wide on web, 35 mm in print; monogram 24 px.
- **Backgrounds:** obsidian or dark photographic plates. On white (rules, letters, school documents) use the lockup with a subtle dark plate behind it, never placed on pure white directly.
- **3D use:** the monogram may be extruded as a glass-and-steel mesh only if it matches the 2D logo exactly (same geometry, emerald glass, polished steel bevel, gold specular).
- **Hierarchy:** SINVERSE lockup is the hero. SIN School of AI is always visible but secondary. Never let a sponsor logo exceed the SIN badge in size.

## 4. Colour system

Four families from the brief: **emerald, obsidian, aged gold, SIN red**. Emerald is light and life; obsidian is the void; gold is legacy and honour; red is SIN identity and danger.

### 4.1 Core tokens

```css
:root {
  /* Obsidian — surfaces */
  --obsidian-950: #030806;   /* void, 3D clear colour */
  --obsidian-900: #07120E;   /* app background */
  --obsidian-800: #0B1F17;   /* deck background, panels */
  --obsidian-700: #102B22;   /* raised cards */
  --obsidian-600: #173A2E;   /* borders on dark */

  /* Emerald — primary */
  --emerald-900: #0B4936;    /* table headers, deep fills */
  --emerald-700: #0E7A45;
  --emerald-500: #1FB85A;    /* primary actions */
  --emerald-400: #2EE06F;    /* glow, focus, active */
  --emerald-200: #A8F5C4;    /* glints, highlights */

  /* Aged gold — titles, honour */
  --gold-500: #C7B484;       /* feature titles */
  --gold-400: #C9C4AD;       /* secondary text on dark */
  --gold-300: #F3E6C7;       /* specular, premium text */
  --bronze-600: #69503A;     /* metal shadow, frames */

  /* SIN red — identity + danger */
  --sin-red-700: #8B0000;    /* SIN badge field */
  --sin-red-500: #C8102E;    /* destructive, Null Engine alerts */

  /* Neutrals */
  --parchment-50: #F6F5EF;   /* light-mode background */
  --sage-100: #E3EDE3;       /* table zebra on light */
  --ink-900: #0A0F0D;        /* text on light */
  --white: #FFFFFF;

  /* Parent badge gradient (footer only) */
  --sin-tech-gradient: linear-gradient(90deg,#5B2BD8 0%,#FF2D55 55%,#FF8A3D 100%);
}
```

### 4.2 Usage ratio (dark mode)
Obsidian 70% · Emerald 15% · Gold 10% · Red ≤ 5% (badge, alerts, Null Engine only).

### 4.3 Semantic tokens
| Token | Value | Meaning |
|---|---|---|
| `--bg` | obsidian-900 | page |
| `--surface` | obsidian-800 @ 72% + blur 16px | glass panels over 3D |
| `--text-primary` | #FFFFFF | body on dark |
| `--text-secondary` | gold-400 | meta, captions |
| `--title` | gold-500 | feature titles |
| `--action` | emerald-500, text obsidian-950 | primary CTA |
| `--focus` | emerald-400 2px ring + 4px glow | keyboard focus |
| `--success` | emerald-400 | restored, paid, scanned |
| `--warning` | #E0A43A | capacity low, clash |
| `--danger` | sin-red-500 | errors, Null Engine, deletion |

### 4.4 Contrast rules
- Body text: white or gold-300 on obsidian only. Never emerald body text on obsidian below 16 px.
- Gold-500 on obsidian-900 is for titles ≥ 24 px only.
- Light mode (rules, consent forms, school letters, invoices): parchment-50 background, ink-900 text, emerald-900 headers. Readability beats spectacle here.
- Every text pair must meet WCAG 2.2 AA (4.5:1 body, 3:1 large). Check it; do not assume.

## 5. Typography

| Role | Font (Google Fonts, free) | Spec |
|---|---|---|
| Feature titles / saga display | **Cinzel** (fallback Cormorant SC, Times New Roman) | Regular 400, ALL CAPS, letter-spacing 0.18–0.32em, thin and widely spaced Roman capitals |
| UI, body, operational text | **Inter** (fallback Segoe UI, system-ui) | 400/500/600, sentence case |
| HUD, codes, timers, QR IDs | **JetBrains Mono** | 500, caps, tracking 0.08em |
| Hindi | **Noto Sans Devanagari** (UI), **Tiro Devanagari Hindi** (display) | match sizes of English counterpart |

Type scale (desktop / mobile, px):
- Display XL 72 / 40 — Cinzel, tracking 0.24em (hero "THE LAST PROTOCOL")
- H1 48 / 32 — Cinzel
- H2 32 / 24 — Cinzel
- H3 20 / 18 — Inter 600
- Body 16 / 16 — Inter 400, line-height 1.6
- Small 14 / 13 — Inter 400
- Micro / HUD 12 / 11 — JetBrains Mono caps

Rules:
- Never set the event name in a typed font; use the logo lockup.
- Never use Cinzel for paragraphs, forms, prices in tables or rules.
- No franchise-style fonts (e.g., Avengers-style condensed metal type).
- Prices: Inter 600 with ₹ symbol and Indian grouping (₹1,745, ₹5,60,000).

## 6. Visual language

### 6.1 Motifs (original, ownable)
- **Stained-glass emerald** — gothic tracery, quatrefoils, lancet arches, leaded lines (taken from the logo).
- **Polished steel bevels** with gold specular glints.
- **The empty throne** — never show who sits on it.
- **Jodhpur DNA** — Mehrangarh-scale sandstone ramparts, jharokha windows, jaali screens, blue-city rooftops, stepwell geometry. Fuse gothic + Rajput architecture; this is what makes SINVERSE ours.
- **The city map** — six panels forming one illustrated Jodhpur map; each zone owns one panel.
- **Null Engine** — represented abstractly: a red-black void, deletion scanlines, pixels dissolving into ash. No face, no mask, no armour.

### 6.2 Imagery and lighting
- Photoreal, IMAX-grade, low-key. God rays through tall windows, volumetric dust, light fog, wet reflective floors.
- Grade: obsidian shadows, emerald midtones, warm gold highlights. Red only as a threat accent.
- No people with recognisable faces unless consented event photos.

### 6.3 Iconography
- 1.5 px stroke line icons on a 24 px grid, rounded joins off (sharp, architectural).
- Style: Lucide/Phosphor-compatible outlines, coloured gold-400 by default, emerald-400 when active.
- Six zone glyphs drawn as stained-glass medallions (circle with tracery + discipline symbol): gear-bolt (Invention), lightbulb-quill (Ideas), controller-crest (Gaming), robot-arm (Machines), mic-flame (Culture), mask-brush (Fandom). Never use franchise symbols.

## 7. Zone sub-system

Each zone keeps the obsidian base and gold titles; only the accent shifts. Display name is config; discipline label is always shown.

| Zone (display) | Discipline | Story role | Accent | Motif | Panel on city map |
|---|---|---|---|---|---|
| Wakanda | Invention — Hackathon | Restore invention | `#2EE06F` emerald | circuit tracery in glass | water and power lines |
| Kamar-Taj | Ideas — Ideathon | Restore ideas | `#7FD3C8` jade-teal | rotating geometric mandala of light | the stepwell of ideas |
| Sakaar | Gaming — BGMI, VALORANT | Restore strategy | `#E0A43A` amber | arena rings, scoreboard pillars | the clocktower square |
| Nidavellir | Machines — Robotics | Restore machines | `#E2733A` forge orange | molten forge, gear rose window | the fort gates |
| Asgard | Culture — Singing, Dance, Finale | Restore expression | `#F3E6C7` gold-white | great hall, throne, sound waves | the main stage / palace |
| Knowhere | Fandom — Cosplay, Comics, Painting, Stalls | Restore imagination | `#B48CF0` amethyst | floating paper panels, ink | the bazaar streets |

Accent use: borders, glows, active tab underline, zone badge, particle tint in that zone's 3D room. Never as page background.

## 8. Pass (Saga Pass) system

Vertical lanyard-card format, ratio 2:3, obsidian card, steel-and-gold bevelled frame, logo at top, tier name in Cinzel, price in Inter 600, foil strip with date, individual QR at bottom.

| Tier (display) | Price public / institution | Entitlement | Card scene | Frame accent |
|---|---|---|---|---|
| S.H.I.E.L.D. Day | ₹199 / ₹199 | One chosen date | night Jodhpur skyline | steel |
| Bifrost Two-Day | ₹329 / ₹279 | Both days | dawn sky bridge of light over the fort | steel + emerald |
| Avenger Competitor | ₹399 / ₹349 | Both days + 1 competition | lone hero silhouette on ramparts, back to camera, generic clothing | gold |
| Infinity Multi-Event | ₹499 / ₹449 | Both days + 2 compatible competitions | six zone medallions in a ring (NOT six gems) | gold + emerald foil |

- Issued tickets show: holder name, valid date(s), tier, booked categories, unique QR, ticket ID in JetBrains Mono.
- Tier names are pending clearance; keep them configurable.
- Infinity art must not show six coloured stones. Avenger art must not show any costume, mask or cloak resembling a franchise character.
- Prices and terms come from the latest approved event guide, never from this file if they differ.

## 9. 3D and WebGL art direction

### 9.1 World
- Entry scene: the **Hall of the Last Protocol** — gothic-Rajput hall, empty throne, tall emerald stained-glass windows, floating monogram above the throne.
- Six zone portals arranged in a half-ring around the hall; each opens to a zone room (scroll or click to travel).
- The city map hangs as a giant tapestry; panels light up as zones are "restored" (tied to real schedule/results data).

### 9.2 Materials (PBR)
- Emerald glass: `MeshPhysicalMaterial`, transmission 0.9, thickness 0.6, ior 1.57, attenuationColor #0E7A45, emissive #1FB85A at 0.15–0.4.
- Steel: metalness 1, roughness 0.25, gold-tinted env reflections.
- Obsidian floor: black, roughness 0.15, screen-space or planar reflections on desktop only.
- Sandstone: warm albedo #9C6B45, roughness 0.85, normal-mapped.

### 9.3 Lighting and post
- Key: cool emerald directional through windows; fill: warm gold low-intensity; rim: steel white.
- Volumetric god rays (cheap cone meshes + noise on mobile; post-process on desktop).
- Dust particles 500–3000 depending on tier, slow drift.
- Post stack (desktop): ACES tonemapping, bloom (threshold 0.85, intensity 0.6), subtle vignette, film grain 0.03, chromatic aberration only during Null Engine glitches.
- Fog: exponential, colour obsidian-900.

### 9.4 Performance budget (India mid-range Android is the baseline device)
| Metric | Budget |
|---|---|
| First interactive (4G) | < 4 s; show 2D shell + loader immediately |
| Initial 3D payload | ≤ 6 MB; lazy-load each zone room |
| Draw calls | ≤ 150 mobile, ≤ 400 desktop |
| Triangles on screen | ≤ 300k mobile, ≤ 1.5M desktop |
| Textures | KTX2/Basis, max 1024 mobile, 2048 desktop |
| Meshes | glTF + Draco/Meshopt, instancing for repeats |
| Frame rate | 60 fps desktop, ≥ 30 fps stable mobile |

- Three quality tiers (Low / Medium / Cinematic) auto-detected via GPU tier + FPS probe; user can switch in settings.
- **2D fallback is mandatory:** every function (buy pass, schedule, map, results) must work with WebGL off, on low battery, or with `prefers-reduced-motion`.

## 10. Motion system

| Token | Duration | Easing | Use |
|---|---|---|---|
| `--motion-micro` | 120 ms | cubic-bezier(.2,0,0,1) | hover, press |
| `--motion-ui` | 240 ms | cubic-bezier(.2,0,0,1) | panels, tabs, toasts |
| `--motion-reveal` | 600 ms | cubic-bezier(.16,1,.3,1) | title reveals, cards |
| `--motion-camera` | 1.6–2.4 s | easeInOutCubic | 3D camera travel between zones |
| `--motion-cinematic` | 4–6 s | custom | intro, map unfold, finale |

Signature moves:
- **Glass ignite:** stained-glass tracery lines draw in, then emerald light fills the panes (logo loader, zone unlock).
- **Protocol scan:** a thin emerald scanline sweeps a card left→right (QR validation, payment success).
- **Null deletion:** red scanlines + pixel-to-ash dissolve (errors, sold-out, story threats). Max 600 ms; never on core forms.
- **Map restore:** a city-map panel flips from blank parchment to illustrated, with gold dust burst.
- Titles: letter-spacing animates from 0.6em to 0.24em while fading in.

Rules: one cinematic moment per screen; skip button on every intro; respect `prefers-reduced-motion` (replace with 150 ms fades, no camera moves, no flashes). No strobing above 3 flashes per second.

## 11. Sound (original only)
- Ambient: low choir pad + distant wind in stone hall, tabla/dhol pulse hidden under it for Jodhpur identity.
- UI: soft glass chime (hover off by default), steel click (press), rising shimmer (success), sub-bass hum + reverse glitch (Null Engine error).
- Audio is **muted by default** with a visible toggle; remember choice.
- No film soundtracks, sound logos or sampled franchise audio.

## 12. UI components

- **Buttons**
  - Primary: emerald-500 fill, obsidian-950 text, Inter 600, radius 2 px (architectural, not pill), 48 px min height, inner gold hairline on hover + emerald glow.
  - Secondary: transparent, 1 px gold-500 border, gold-300 text.
  - Ghost / tertiary: text only, gold-400, underline on hover.
  - Destructive: sin-red-500 border and text.
- **Glass panel:** obsidian-800 @ 72%, backdrop blur 16 px, 1 px border rgba(199,180,132,0.25), corner tracery ornament (SVG) on hero panels only.
- **Zone card:** medallion icon, display name (Cinzel), discipline label (Inter caps), accent underline, capacity bar.
- **Pass card:** as Section 8; flip on tap to show entitlements.
- **Schedule:** two-day tabbed timeline, zone colour chips, clash warnings in amber, "Booked" in emerald.
- **HUD:** top bar with monogram, countdown (JetBrains Mono), audio toggle, quality toggle, language toggle (EN | हिं), account.
- **Scoreboard:** story progress (6 panels restored) shown separately from judged competition results — never mix the two.
- **Forms:** light or dark; labels always visible above fields, 16 px min input text, inline errors in sin-red-500 with icon + text.
- **Toasts:** bottom-centre on mobile, top-right desktop, 4 s, protocol-scan animation.
- **Radius scale:** 2 / 4 / 8 px only. Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- **Grid:** 12 columns desktop (max 1280 px, gutter 24), 4 columns mobile (gutter 16).

## 13. UX principles

1. **Spectacle frames, clarity converts.** 3D is for arrival and exploration; booking, payment, roster and consent flows are calm 2D.
2. **Three taps to a pass.** From any screen: Passes → choose tier → checkout.
3. **Show the rules plainly:** what a pass includes, dates, refund policy, clash rules, before payment.
4. **Institution-first flow:** captain → institution + faculty contact → named roster (min 5) → tiers per member → categories → pay → individual QR per person.
5. **Clash prevention:** Infinity bookings are checked against both categories' times, with 10-minute movement buffers, before payment.
6. **Honest capacity:** live remaining seats; never fake scarcity or countdown pressure.
7. **Privacy:** minimal data; no Aadhaar or bank details collected; guardian consent for school students; sensitive data never shown on public screens.
8. **Bilingual:** every key screen in English and Hindi.
9. **Offline resilience:** tickets and personal timetable cached for gate entry (PWA).

## 14. Accessibility
- WCAG 2.2 AA minimum. Full keyboard navigation of the 3D world (Tab cycles portals; Enter travels).
- Every 3D hotspot has a DOM equivalent with aria-label.
- Captions for all narration and video; transcripts for the intro and finale.
- Touch targets ≥ 44 px. Text resizable to 200% without breaking.
- Accessibility / faculty lane and quiet-room info visible on the venue map.

## 15. Voice and copy

- Tone: cinematic in headlines, plain and exact in instructions.
- Headlines (Cinzel caps): "THE LAST PROTOCOL", "BUILD BEFORE THE BLACKOUT", "RESTORE THE SIX SYSTEMS", "JODHPUR ACTIVATES THE LAST PROTOCOL".
- Instructions: short sentences, numbers first. "Your pass covers both days and one competition."
- Hindi lines are written natively, not machine-literal. Example: "ब्लैकआउट से पहले बनाओ।"
- Never promise celebrities, screenings, prizes or partners that are not confirmed.
- Content series names: "Build before the blackout", "Meet the five", "Inside Wakanda" (or the cleared zone name), "Jodhpur activates the Last Protocol".

## 16. Do / Don't

**Do**
- Lead with the empty throne, window light and emerald glass.
- Blend gothic stained glass with Jodhpur architecture.
- Keep SIN School of AI badge visible on every screen.
- Use the discipline label next to every zone name.
- Provide a 2D, reduced-motion path for everything.

**Don't**
- Don't use any franchise logo, character, gem set, prop or font.
- Don't recolour or redraw the logos.
- Don't put body text in Cinzel or emerald.
- Don't use red as a decorative colour.
- Don't block booking behind an intro animation.
- Don't autoplay sound.

## 17. Deliverable templates

When asked for a screen or component, output in this order:
1. Purpose and user (one line).
2. Layout (wireframe description or code).
3. Tokens used (colour, type, motion).
4. 3D/motion notes with quality-tier behaviour.
5. Accessibility + reduced-motion fallback.
6. Copy in English and Hindi.

When asked for an AI image prompt, use:
`[subject], photoreal IMAX still, gothic-Rajput hall with emerald stained-glass windows, volumetric god rays, floating dust, wet obsidian floor reflections, aged-gold highlights, low-key lighting, anamorphic 2.39:1, no text, no logos, no franchise characters, no masks, no gemstones set` — then add the zone accent and motif.

Code defaults: React + Vite, Three.js via React Three Fiber + drei, postprocessing, GSAP or Framer Motion for UI, Tailwind mapped to the tokens above, PWA for tickets.

## 18. Final checklist (run before delivering anything)

- [ ] Logos untouched, correct hierarchy, clear space respected.
- [ ] Only brand tokens used; red ≤ 5% and only for identity or danger.
- [ ] Cinzel only for titles; Inter for all operational text.
- [ ] Contrast checked to AA.
- [ ] No franchise logo, character, prop, gem set, font, clip or audio.
- [ ] Zone and tier names pulled from config, discipline labels shown.
- [ ] Booking path reachable in 3 taps and works without WebGL.
- [ ] Reduced-motion and mobile Low tier tested.
- [ ] Prices, dates and rules match the latest approved event guide.
- [ ] English + Hindi copy present on key screens.
