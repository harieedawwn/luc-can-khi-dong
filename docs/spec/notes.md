# Decisions & findings (2026-12-16) — these override MASTER_SPEC where they differ

## Teacher/user decisions
1. CI/CD: the old "never touch workflows" rule is **lifted**. Pages source = GitHub Actions; we own `.github/workflows/pages.yml`.
2. 3D library: drop `teardrop` (Giọt nước) and `capsule` (Khoang tàu vũ trụ) from what the user can pick. Show the 19 GLB models + procedural `cylinder` and `rhombus`.
   Hide them in the UI list only (picker/library view); `geom/library.js` and tests stay untouched.
3. Body stretch for the 6 car-type GLB models (car_sedan, car_suv, race_f1, race_proto, truck_box, truck_fairing):
   C_D held at the value of the unstretched model (same U, α); frontal area A and the flow bake come from the stretched geometry;
   state this in the "Giả thiết mô hình" panel. Builder mode (`catalog.js`) stays 100% as is.
4. Sky: `assets/sprites/sky-vertical-1x4.webp` is the new HD 1024×4096 (logo removed; clouds and green hills painted in).
   `sky-vertical-1x4-512.webp` is the low-tier copy. The separate cloud-*.webp give foreground parallax; `ground-horizon.webp` is optional now that the sky has its own ground — use it only if it lines up with h = 0.
5. Top navigation: exactly **2 big tabs**: «Lực cản không khí» (luc-can; inside it keeps its own switch Rơi tự do / So sánh ↔ Thả dù) and «Khí động học 3D» (khi-dong; inside it keeps Thư viện 3D ↔ Tự lắp ghép).

## Mockup vs spec
Follow the spec over `docs/reference/ui_mockup_concept4.jpg`: title on one line (`LỰC CẢN KHÔNG KHÍ & KHÍ ĐỘNG HỌC`), decimal comma, no avatar, no "Concept 4" subtitle. Take from the mockup: light frosted shell, dark 3D chamber, left control card, right data card, big segmented tabs centre-top.

## Architecture
- Shell (`index.html`, `shell/`) + one same-origin iframe per app. Reason: the apps collide on ids (`#app #stage #legend`), classes (`.seg`), global `html/body` rules and Space/B key handlers; iframes isolate all of that with zero core edits.
- Lazy: the khi-dong iframe is created only when its tab is first opened (three.js ≈1 MB). Hidden app gets paused.
- Each app reads `?embed=1` → adds `html.embed`: hides its own header/title/school, its own fullscreen button and fullscreen dialog. Everything else stays.
- luc-can is bundled with esbuild in release (no source change) so a cached old module can never mix with a new one.

<a id="protocol"></a>
## postMessage protocol (shell ↔ app), all messages `{lcd: <type>, ...}`
| from → to | type | payload | effect |
|---|---|---|---|
| shell → app | `show` / `hide` | — | resume / pause the app loop (no rAF work while hidden) |
| shell → app | `tier` | `{tier:'low'|'medium'|'high'|'auto'}` | apply quality tier |
| app → shell | `ready` | `{app:'luc-can'|'khi-dong'}` | shell drops the loading state |
| app → shell | `key` | `{key:'f'}` | optional: shortcuts the shell owns (fullscreen) |
Shell focuses the visible iframe after a tab switch so Space/B reach the app.

## Quality tiers
Initial tier from `hardwareConcurrency`, `deviceMemory`, mobile UA, software-WebGL check (khi-dong `guessTier` + `quality.js` already do most of it).
low: DPR ≤ 1.25, coarse solver, fewer smoke particles · medium: DPR ≤ 1.5 · high: DPR ≤ 2. Then khi-dong's existing FPS governor adjusts live (it already has hysteresis). User override in shell settings, stored in localStorage `lcd.tier`.

## Version / reload
CI writes `_site/version.json` `{v, builtAt}` and injects the same `v` into the shell (`window.__BUILD`) and into iframe/asset URLs (`?v=`).
Shell fetches `version.json?t=Date.now()` with `cache:'no-store'` at start and every 5 min + on `visibilitychange`. New version → reload button gets a dot + tooltip "Có bản mới". Click: unregister service workers, clear Cache Storage, `location.replace(url with ?v=new)`.

## Findings from the audit
- khi-dong had **no GLB pipeline**: models are procedural (`geom/library.js`) and the same geometry is baked into the flow solver (`flow.setModel`) and gets per-vertex heatmaps. So GLB = display layer only; the procedural model stays the (hidden) physics source and the GLB is fitted to its bbox; heatmaps transfer to GLB vertices by nearest procedural sample.
- khi-dong already has: 13-step FPS quality governor (`src/quality.js`), `guessTier` (`src/main.js`), `RoomEnvironment` + PMREM (`src/render/scene.js`), main camera near = 0.05 (thumbnail camera is 0.02: raise to 0.05 if it flickers).
- Frontal area is computed from the assembled mesh (`geom/assemble.js` rasterArea) → scaling the procedural parts changes A by itself.
- luc-can bug #4 root cause: `fmt(..) + ' m'` uses a normal space → use `' m'` (NBSP).
- Bugs #3 and #6 are also removed structurally (shell header sits outside the iframe; luc-can's `#fsBtn` hidden in embed), but still fix the CSS inside the app.
- Docs in the handoff pointed at files that never existed (`manifest-all.json`, `data/*.json`, `modules/luc-can/*`, `refs_*`). Use `docs/AI_MAP.md` instead.
- Sprite PNGs (1.9 MB) were converted to WebP (≈0.3 MB). `rig-anchors.json` paths now point to the `.webp` names in `assets/sprites/`.
- luc-can loaded Google Fonts; self-host Be Vietnam Pro (vi + latin subsets) in `shell/fonts/` and reuse it in luc-can.
