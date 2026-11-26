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
- Loading only the active locale's Devanagari fonts (`Noto Sans Devanagari` / `Tiro Devanagari Hindi`) when `locale === 'hi'` and avoiding initial `opacity: 0` on the hero `<h1>` animation will bring simulated 4G mobile LCP below the `2.5 s` target in Prompt 4.
