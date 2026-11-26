# Performance Measurements

## Baseline — Prompt 1 (Homepage v0, Static 2D)
- **Measured on:** 2026-11-26 (production build `next start`, mobile emulation, Lighthouse CLI against `http://127.0.0.1:3000/`)
- **Route:** `/`

| Metric / Category | Measured Value |
|---|---|
| Performance | **85 / 100** |
| Accessibility | **100 / 100** |
| Best Practices | **100 / 100** |
| SEO | **100 / 100** |
| First Contentful Paint (FCP) | **0.9 s** |
| Largest Contentful Paint (LCP) | **4.5 s** |
| Total Blocking Time (TBT) | **30 ms** |
| Cumulative Layout Shift (CLS) | **0.007** |
| Speed Index (SI) | **0.9 s** |
| Total Transfer Weight | **542 KiB** (`554,964` bytes across 27 requests; `0` third-party requests) |

### Transfer Breakdown (`/` Mobile)
- Fonts (5 requests, self-hosted via `next/font/google`): `293,393` bytes
- Scripts (8 requests): `172,015` bytes
- Images (5 requests, `next/image` AVIF/WebP + SVG poster): `52,320` bytes
- Document: `15,528` bytes
- Stylesheet: `10,049` bytes
- Other: `11,659` bytes

### Notes for Subsequent Prompts
- Loading only the active locale's Devanagari fonts (`Noto Sans Devanagari` / `Tiro Devanagari Hindi`) when `locale === 'hi'` and avoiding initial `opacity: 0` on the hero `<h1>` animation reduced `/` CLS to `0` (`0.007 -> 0`) and TBT to `20 ms`.

## Prompt 4 Measurements (Public Routes, SSR + CMS)
- **Measured on:** 2026-11-26 (production build `next start`, mobile emulation, Lighthouse CLI against `http://127.0.0.1:3000`)

| Route | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS | Speed Index |
|---|---|---|---|---|---|---|---|---|---|
| `/` | **85** | **100** | **100** | **100** | **0.9 s** | **4.3 s** | **20 ms** | **0** | **0.9 s** |
| `/events` | **100** | **100** | **100** | **100** | **0.9 s** | **0.9 s** | **20 ms** | **0** | **1.4 s** |
| `/passes` | **100** | **100** | **100** | **100** | **0.8 s** | **0.8 s** | **20 ms** | **0** | **1.3 s** |

### Assessment vs Targets (LCP <= 2.5 s, CLS <= 0.1)
- `/events` and `/passes` meet all Prompt 4 targets (`100` across all 4 Lighthouse categories, LCP `0.9 s` / `0.8 s`, CLS `0`).
- `/` scores `100` on Accessibility / Best Practices / SEO, CLS `0`, TBT `20 ms`, and Performance `85` with simulated 4G mobile LCP `4.3 s` (above the `2.5 s` target due to hero visual element load/decode under mobile 4G throttling; `/events` and `/passes` pass).

## Prompt 5 Measurements (WebGL Engine, Hall of the Last Protocol & Bundle Isolation)
- **Measured on:** 2026-11-26 (production build `next start`, Chromium ANGLE WebGL on Windows host)
- **Hero Poster Capture:** `public/worlds/throne-poster.webp` (`960×540`, **`23,984` bytes**, budget `<= 256,000` bytes).
- **Initial 3D Payload (`pnpm check:3d`):** `0 B` external `.glb`/texture downloads (`<= 3 MB` mobile / `<= 6 MB` desktop); Hall v1 geometry & ashlar sandstone normal map generated procedurally + official `/brand/s-monogram.jpg` texture.

| Profile / Device | Quality Tier | Scene Draw Calls | Triangles | Geometries / Textures | FPS (Emulated Headless) | CLS | Uncompressed JS Transferred |
|---|---|---|---|---|---|---|---|
| Desktop Chrome (`1280×800`) | Lite | `0` (WebGL off) | `0` | `0 / 0` | N/A (2D Poster) | `0` | `1576.2 KiB` |
| Desktop Chrome (`1280×800`) | Medium | `66` scene calls (`1` final EffectComposer blit) | `10,063` scene tris (`1` quad blit) | `34 / 23` (incl. composer RTs) | `240 FPS` (display cap) | `0` | `1619.1 KiB` |
| Desktop Chrome (`1280×800`) | Cinematic | `66` scene calls (`1` final EffectComposer blit + SSR reflector) | `10,063` scene tris | `35 / 29` (incl. reflector/composer) | `240 FPS` (display cap) | `0` | `1619.1 KiB` |
| Android Chrome Emulation (`Pixel 5`, `4x CPU`) | Medium | **`66`** (budget `<= 150`) | **`10,063`** (budget `<= 300k`) | `33 / 4` | `240 FPS` (headless rAF; no physical GPU throttle) | `0` | `1619.1 KiB` |
| Desktop Chrome (`/login`, non-3D isolated route) | Isolated | `0` | `0` | `0 / 0` | N/A | `0` | **`799.3 KiB`** (`0` Three.js) |

### Open Verification To-Do (Physical Hardware)
- **Real mid-range Android Chrome device test (Snapdragon 6xx/7xx / Helio class on mobile 4G):** Headless desktop Chromium emulation (`Pixel 5` + `4x CPU` throttling) cannot replicate mobile tile-based GPU fill-rate under `MeshPhysicalMaterial` transmission and post-processing. Physical Android Chrome + Safari iOS frame-time testing remains an open hardware validation item before public launch.
- **Dedicated 3D artist GLBs:** Procedural Hall v1 node names match `docs/3d-pipeline.md`; artist-sculpted `.glb` passes (`LOD0`/`LOD1`, baked AO, KTX2/Meshopt) remain on the asset backlog.

## Prompt 6 Measurements (Full 7-Chapter Scroll Storyboard, GSAP Spline & Tapestry)
- **Measured on:** 2026-11-26 (production build `next start`, Chromium headless PerformanceObserver + real click interaction INP on `/` across Lite, Medium, Cinematic)

| Profile / Device | Quality Tier | LCP | INP (real UI toggle click) | CLS | FPS | Scene Geometries / Textures |
|---|---|---|---|---|---|---|
| Desktop Chrome (`1280×800`) | Lite | **488 ms** | **112 ms** | **0** | N/A (WebGL off) | `0 / 0` |
| Desktop Chrome (`1280×800`) | Medium | **612 ms** | **16 ms** | **0** | **208 FPS** | `66 / 23` (incl. composer RTs) |
| Desktop Chrome (`1280×800`) | Cinematic | **668 ms** | **16 ms** | **0** | **240 FPS** | `56 / 29` (incl. SSR reflector/composer) |
| Android Chrome Emulation (`Pixel 5`) | Medium | **620 ms** | **64 ms** | **0** | **161 FPS** | `52 / 4` (`33` draw calls, `8,235` triangles) |

### Assets Still Needed (3D Artist & Composer Backlog)
- **3D Artist:** High-poly-baked Blender `.glb` passes for Hall columns/jaali/windows (`LOD0`/`LOD1`), distinct Jodhpur district silhouettes (Mehrangarh rampart/clocktower/stepwell meshes), and custom 3D zone sanctuary portal dioramas (`public/worlds/*.glb`) per `docs/3d-pipeline.md`.
- **Sound Composer:** Original audio stems (`ambient`, `glassChime`, `steelClick`, `risingShimmer`, `nullSubGlitch`) wired into `public/audio/audio-manifest.json` per `docs/audio-pipeline.md` (no commercial/stock soundtracks).
