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
| app → shell | `beat` | — | nhịp tim ≤ 1/2 s; im > 6 s → shell hiện băng lỗi |
| app → shell | `goto` | `{app}` | khi-dong không có WebGL2: nút «Quay lại tab Lực cản» |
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

---
# Round 2 (2026-12-17) — teacher brief `docs/source-docs/BRIEF-2026-12-17-tinh-gon-ui.md`
Goal: both tabs look and work like ONE product, minimal, readable from the back of a classroom. Taste gate approved layout: `docs/preview/index.html`.

## Repairs done by the manager
- Commits "Step 1–3/3" (an outside AI) edited frozen cores: `src/flow/*`, `src/physics/aerodata.js` (moving-ground LBM, smagorinsky cs 0.22→0.16). Restored to the original (commit after b9a5d62). Floor is static again; `setMovingGround` is never called; ground note hidden.
- Same commits deleted the GLB pipeline, stretch feature and luc-can sprites ("restore procedural"). Kept as is (procedural look) unless the user asks back. Do NOT re-add them.
- `test/flow.test.mjs` "determinism" can fail only under full-suite CPU load (passes alone and as a file). Known flake; don't "fix" the solver for it.

## Decisions for round 2
1. One design system: `shell/ui-kit.css` (tokens + `kit-*` components). The shell AND both apps link it (`../../shell/ui-kit.css`). Class prefix `kit-` makes sharing safe; the old "no shared CSS" rule is replaced by "share only ui-kit.css". `shell/tokens.css` is superseded (delete once nothing links it).
2. Same layout in both tabs: left card «Thí nghiệm» (mode segmented → object/model → 2–3 sliders → «Hiển thị» chips → closed «Thêm»; footer: primary action + reset), centre stage, right card «Số liệu» (4 readouts, 2 hero + 2 small; chart segmented; pin). No bottom dock, no floating tool rows, no gear menu inside apps. Phones: both cards become drawers opened by stage pills (kit drawer pattern).
3. Remove, don't hide: «Hạt» flow mode (UI + module init), «Tàu lượn» `plane_glider` (picker HIDDEN set), university-level readouts and settings.
4. khi-dong keep-list. Readouts: F cản (hero, amber), F nâng (hero, green), C_D, C_L; chart F(t) / F theo v; pin-compare. Controls: Thư viện 3D ↔ Tự lắp ghép, group chips + model tiles, Tốc độ gió (m/s, show km/h small), Góc tấn α, Hiển thị chips {Dòng khói, Màu tốc độ, Bản đồ trên thân: Tắt/Áp suất/Ma sát, Vectơ lực}, Góc nhìn {Nghiêng=overview, Bên cạnh=side, Từ trên=top}, «Thêm»: Môi trường (không khí ở mặt đất / trên cao, if present), Âm thanh. Everything else in readouts/settings (độ nhớt, Re, Strouhal, nhiệt độ hãm, áp suất toàn phần, lực Archimedes, solver/quality stats, scenarios list…) leaves the UI. Physics still computes them; tests stay valid.
5. luc-can: deploy altitude is a first-class control: slider «Độ cao bung dù» in the left card + draggable amber «Bung dù … m» marker on the altitude ruler (same state `S.autoH`, clamped [200, h1−50], step 50 snapping), + big amber «Bung dù ngay» button on the stage while a parachute is falling and not yet open. Mode 2 (So sánh vật rơi): applies only to objects that carry a parachute; if mode 2 has none, the controls are hidden there (no new physics).
6. Smoke colour by speed (khi-dong): colour each smoke sample by s = |u| / U∞ with a fixed diverging map slow `--flow-slow` #2B6CB0 (s ≤ 0,5) → `--flow-mid` #E8EEF5 (s = 1) → fast `--flow-fast` #E4572E (s ≥ 1,5). Fixed scale (not auto-normalised) so colours mean the same for every model. Legend bottom-left of the stage («Tốc độ dòng khí so với gió tới · Chậm — Nhanh»). Toggle «Màu tốc độ» default ON. Contract: `smoke.setColorBy('speed'|'none')`, legend module `src/ui/flowlegend.js` exports `mount(stageEl)` and `setVisible(bool)`.
7. «Cách đọc» (khi-dong; luc-can gets one for the graph): a `kit-pill` top-right of the stage opens a `kit-pop`, hidden by default, closes on outside click / Esc. ≤ 5 short lines, written in `docs/spec/copy.md` (manager owns the wording).
8. Type sizes are the kit's fluid tokens; no font below `--fs-small`. Every label one line (no broken words: `word-break: keep-all`, short Vietnamese labels).

## Round 3 — kích thước mô hình (thầy duyệt 2026-12-18)
- Lý do: máy bay chở khách (1:30 ≈ 1,2 m) và xe con (1:4 ≈ 1,2 m) cùng cỡ trong buồng → không thấy máy bay "lớn thật".
- Hướng: giữ MỘT buồng, MỘT lưới tính; chỉnh nhẹ tỉ lệ mô hình để thứ tự cỡ thật đúng (xe < xe tải < trực thăng < máy bay) mà không vượt cửa sổ buồng (`TUN`, rộng z ±1,2 m).
- **Ngoại lệ có phép cho vùng đóng băng:** trong `apps/khi-dong/src/geom/library.js` chỉ được sửa (a) các hệ số tỉ lệ `s` của hàm `frame(...)` của từng mô hình và (b) chuỗi `note` «Mô hình tỉ lệ 1:N». KHÔNG sửa hình học, aerodata, flow, physics. Nếu vân tay vật lý (`test/fingerprint*`) đổi ngoài các mô hình được chỉnh → dừng và báo.
- Nhãn «Thật ≈ X m», thanh thước trong buồng và dải «So cỡ thật» chỉ ở lớp UI/render.
