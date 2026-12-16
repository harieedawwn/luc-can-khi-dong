Status: CLAIMED 11:53Z 2026-12-16
Needs: P01
Touches: apps/khi-dong/src/styles.css, apps/khi-dong/src/ui/**, apps/khi-dong/src/quality.js, apps/khi-dong/src/main.js (guessTier only), apps/khi-dong/index.html
Model: Sonnet 5.5 · medium — reskin with pre-written tokens + small logic changes
Chain: no
Deploy: no · Screenshots: ≤8, 1–2 contact sheets
Read: apps/khi-dong/SPEC.md §8 (UI), docs/DESIGN.md, shell/tokens.css, docs/spec/notes.md (decisions 2, quality tiers), docs/reference/ui_mockup_concept4.jpg, skill art-direction

## Do
- Hybrid skin: map khi-dong CSS variables to DESIGN tokens (light frosted panels/cards, cobalt primary instead of red, navy text, amber for drag numbers) while the chamber/hall stays dark (`--chamber`). Change variables first, rules only where needed. Mono numerals stay.
- Two control tiers (MASTER_SPEC §3): Tier 1 always visible (model/group, wind speed, angle of attack, play/pause, flow / vectors / sensor toggles); Tier 2 (advanced, builder sizes, camera, flow options) opens in place, never covers the chamber, and is reachable on desktop without hunting.
- Bug #10: `.p8-extra.p8-collapsed` must not hide Flow/Camera controls on desktop (≥ 1024 px): open by default there, toggle still works; keep collapse on narrow layouts.
- Icons: replace khi-dong's inline icon set (`icon(name)` in ui/shell.js) and model thumbnails' category icons with `assets/svg_ui/sprite.svg` / `assets/svg_models/sprite.svg` symbols (relative `../../assets/...`; the bundle is served from `_site/apps/khi-dong/`). Keep the webp model thumbnails.
- Library list: hide `teardrop` and `capsule` in the picker only (notes decision 2).
- Tiers: low / medium / high per notes.md (DPR caps; medium = new), user override via the shell `tier` message, `auto` keeps the existing governor. Don't change the ladder steps' meaning.
## Done when
- [ ] `npm test` (34 + fingerprints) passes.
- [ ] At 1366×768 and 1920×1080: Flow and Camera controls visible without clicking anything (Playwright `isVisible`).
- [ ] Picker shows 21 models (19 + cylinder + rhombus).
- [ ] `?tier=low` → renderer pixel ratio ≤ 1.25; medium ≤ 1.5; high ≤ 2 (read `window.__app.scene.renderer.getPixelRatio()`).
- [ ] Contact sheet desktop + phone landscape matches the mockup mood; chamber unchanged inside (imgdiff of a cropped chamber region with UI hidden = 0 changed px).
## Log
