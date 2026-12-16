Status: DONE
Needs: —
Touches: index.html, shell/**, tools/release.mjs, test/**, package.json, apps/luc-can/index.html, apps/luc-can/css/styles.css (embed block only), apps/luc-can/js/main.js (embed + message hook only), apps/khi-dong/index.html, apps/khi-dong/src/ui/shell.js (embed hook only), apps/khi-dong/src/main.js (message hook only), apps/khi-dong/src/styles.css (embed block only)
Model: Sonnet 5.5 · high — many edge cases (iOS fullscreen, key focus across iframes, cache/version) on a clear spec
Chain: no
Deploy: yes · Screenshots: ≤8, viewed as 1–2 contact sheets
Read: CLAUDE.md, docs/spec/notes.md (all), docs/DESIGN.md (Layout, Components), skill web-ui-multidevice, skill art-direction

## Do
0. FIRST, before any edit: write `test/fingerprint.test.mjs` (+ `test/fingerprint.json`) recording physics output of the untouched cores, and wire it into root `npm test` (after khi-dong's 34 tests).
   - luc-can: run `js/physics.js` headless (it imports `S` from `main.js`: alias/stub `main.js` with a plain `S` object built from `DEFAULTS`) for 6 scenarios (mode 1 single/split h=1000, mode 2 air pairs ball/flat and steel/glass h=20, mode 2 vacuum) → landing time, landing speed, v at t=5 s (rounded 1e-6).
   - khi-dong: aero coefficients (C_D, C_L, F_drag) for every LIBRARY model at U=20 m/s, α=0 and α=10, via the same modules its tests use (`test/stubs.mjs`).
   Record from the current tree (it is the original code), commit "fingerprint baseline" before touching anything else.
1. Shell (`index.html`, `shell/shell.css`, `shell/shell.js`, `shell/fonts/`): replace the P0 placeholder.
   - Header per DESIGN.md: full title one line at every viewport ≥ 640 px wide (shrink font via clamp, never ellipsis); 2 big tabs «Lực cản không khí» / «Khí động học 3D» with sliding indicator (icons `ic-mode-parachute`, `ic-mode-wind-tunnel` from assets/svg_ui/sprite.svg; below 900 px: icon + short label «Lực cản» / «Khí động 3D»); tools cluster [Tải lại bản mới · Chất lượng · Toàn màn hình] left of the school name; school name right-most, nowrap.
   - Iframes per notes.md (lazy khi-dong, `?embed=1&v=<build>`; `allow="fullscreen"`), send `show`/`hide`/`tier`, focus visible iframe after switching. Remember last tab in localStorage `lcd.tab`.
   - Fullscreen: Fullscreen API on documentElement (+ webkit prefix); try `screen.orientation.lock('landscape')` after entering, ignore failures. iPhone (no Fullscreen API): button toggles a "focus mode" (header collapses to a 36 px bar, `window.scrollTo` trick not needed). Icon swaps fullscreen / exit-fullscreen. Button ≥ 44×44.
   - Rotate overlay: phones (coarse pointer and short side < 600 px) in portrait → full-screen polite overlay «Xoay ngang điện thoại để xem thí nghiệm» with an icon; disappears in landscape. Never on tablets/desktop.
   - Version: implement notes.md#version-reload. Tier menu: Tự động / Thấp / Trung bình / Cao (`lcd.tier`), sends `tier` to both apps.
   - Fonts: self-host Be Vietnam Pro 500/700/800 woff2 (vi+latin) from npm `@fontsource/be-vietnam-pro` copied into `shell/fonts/` (also used by luc-can embed). Credit in assets/CREDITS.md.
2. Embed hooks (minimal, no other change): both apps read `?embed=1` → `html.embed` class; hide own header/title/school + own fullscreen buttons/dialog (luc-can `header`, `#fsBtn`, `#dlg`; khi-dong `#title`, `.school`, `#btnFull`). Handle `show`/`hide` (khi-dong: stop/resume its rAF loop; luc-can: skip draw while hidden) and `tier` (khi-dong: `?tier`-equivalent `state.set({tier})` + quality pin; luc-can: store for P3). Post `ready` when booted. Validate `event.origin === location.origin`.
3. `tools/release.mjs`: bundle luc-can with esbuild (`apps/luc-can/js/main.js` → `_site/apps/luc-can/app.js`, ESM→IIFE is fine; rewrite its script tag), stamp `?v=` on iframe URLs, app.js, CSS; inject `window.__BUILD` into the shell; keep version.json.
## Done when
- [x] `npm test` passes incl. fingerprints; fingerprint.json committed before any other edit (git log shows it first).
- [x] Playwright script `test/ui-shell.spec.mjs` (run with global playwright): at 667×375, 915×412, 1366×768, 1920×1080 → title one line and not truncated (scrollWidth ≤ clientWidth), school one line (height ≤ 1.4 × line-height), header items' rects don't intersect, all header buttons ≥ 44 px (phones) ; at 390×844 with touch → rotate overlay visible; switching tabs keeps both apps working, 0 console errors.
- [x] Hidden app does no rAF work (counter via `window.__app` / test hook stays constant over 2 s while hidden).
- [x] Reload flow: serve `_site`, rewrite version.json → within one check the button shows the dot; clicking loads the new `?v=`.
- [x] One contact sheet of the 4 landscape viewports (both tabs) looks like DESIGN.md.
## Log
- fingerprint baseline committed first (`test/fingerprint.{test.mjs,json}`, luc-can 6 scenarios via a resolve hook that swaps `main.js` for a plain `S`; khi-dong 23 LIBRARY models × α=0/10 at U=20). Wired as 2nd step of root `npm test`. Regenerate only with an approved physics change: `UPDATE_FP=1 node --test test/fingerprint.test.mjs`.
- Shell: `index.html` + `shell/shell.{css,js}` + `shell/fonts/` (woff2 vi+latin 500/700/800, `fonts.css`). luc-can's Google Fonts link removed; it loads `../../shell/fonts/fonts.css`.
- Header layout decision: ≥1280 px single row [title · tabs · tools | school] as DESIGN; 640–1279 px the title and school are **stacked** (two one-line rows) on the left, tabs + tools right — one row cannot hold both strings at ≥44 px buttons (667 px: tabs 270 + tools 132 leave ~240 px). Fonts shrink via clamp, never ellipsis (measured 640→1920 step 20 in the spec). Tabs: icon + short label 640–899, icon only <640, full label ≥900.
- khi-dong show/hide: no scene.js edit — main.js overrides `document.hidden` (own getter) and dispatches `visibilitychange`; scene.js (stop/start) and Boot already listen. The charts loop (`ui/charts.js`) keeps a no-op rAF poll (returns at once on `document.hidden`); P04 may stop it. Test counts `renderer.info.render.frame` for khi-dong, raw rAF calls for luc-can.
- Tier mapping in khi-dong (main.js `embedHooks`): low → tier low + governor pinned step 4; medium → tier low, governor auto from step 1; high → tier high, auto from step 0; auto → `guessTier()` + auto. luc-can only stores `S.tier` for P3.
- Embed: `html.embed` set by an inline head script (`?embed=1`); khi-dong hides `#title`, `#topRight .school`, `#btnFull` in CSS only (shell.js untouched); luc-can hides `header, #fsBtn, #dlg` and collapses `#app` rows.
- release.mjs: esbuild IIFE bundle for luc-can (`apps/luc-can/app.js`, from khi-dong's node_modules), `?v=` stamped on shell css/js, luc-can css/app.js/fonts, khi-dong app.js (its CSS is inlined by its own build); `window.__BUILD` injected; iframe URLs get `?embed=1&v=` from shell.js.
- Gotchas: a Playwright `addInitScript` that clears localStorage also runs inside the same-origin iframes (guard with `window.top === window`). Reading `_site/` / `dist/` with grep/Read is denied in this environment — inspect via the served URL.
- Not done / for later: rotate overlay uses `ic-angle-attack` (no rotate icon in the sprite); iPhone focus-mode and real fullscreen/orientation.lock are untested on a device.
- Run: `npm run build`, serve `_site` on :8080, `node test/ui-shell.spec.mjs [--shots dir]` (not part of `npm test`: needs a server).
