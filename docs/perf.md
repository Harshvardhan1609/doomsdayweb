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
- `/` scores `100` on Accessibility / Best Practices / SEO, CLS `0`, TBT `20 ms`, and Performance `85` with simulated 4G mobile LCP `4.3 s` (above the `2.5 s` target due to the hero visual element load/decode under mobile 4G throttling; `/events` and `/passes` pass). Next pass candidate: smaller inline hero backdrop or priority preloaded hero lockup/poster.
