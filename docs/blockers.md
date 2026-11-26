# Blockers & Open Approvals

## 1. Brand Assets
- **`s-monogram` file format & alpha channel:** The supplied monogram (`media_1795698276320_e7b99642.jpg`, 1024×1024) was delivered as a `.jpg` on an opaque black background rather than a transparent `.png`. Per the byte-for-byte preservation rule, it was copied unmodified to `public/brand/s-monogram.jpg` and mounted on obsidian plates; app icons (`app/icon.png`, `app/apple-icon.png`) were scaled onto `#07120E` obsidian plates.
  - **TODO:** Supply a transparent-background `s-monogram.png` when available so floating/overlay uses can render without a square black plate.

## 2. Launch Gates & Commercial Approvals (Per `web-experience.SKILL.md` §17, §22)
- Venue campus in Jodhpur is unconfirmed (outreach candidates only; Lachoo and JIET excluded).
- Legal merchant entity, GST treatment, and payment gateway credentials are not yet configured.
- Publisher permissions for BGMI and VALORANT remain pending (`esports_sales_enabled=false`).
- Franchise zone/pass aliases (`Wakanda`, `Kamar-Taj`, `Sakaar`, `Nidavellir`, `Asgard`, `Knowhere`, `S.H.I.E.L.D.`, `Bifrost`, `Avenger`, `Infinity`) remain disabled (`franchise_names_enabled=false`) pending legal clearance.
- Sponsor and prize pools remain unconfirmed (`paid_sales_enabled=false`, `public_results_enabled=false`).
