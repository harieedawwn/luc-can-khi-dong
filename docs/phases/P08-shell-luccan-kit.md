Status: DONE
Needs: —
Touches: index.html, shell/**, apps/luc-can/index.html, apps/luc-can/css/**, apps/luc-can/js/main.js, apps/luc-can/js/graph.js, apps/luc-can/js/renderer.js (ruler marker + hit-test only), test/**
Model: Sonnet 5.5 · high — full re-layout of a live app onto the kit + a canvas drag interaction
Chain: no
Deploy: no · Screenshots: ≤10, 1–2 contact sheets
Read: CLAUDE.md, docs/DESIGN.md, docs/spec/notes.md (round 2), docs/spec/copy.md, docs/preview/index.html (the target), apps/luc-can/ARCHITECTURE.md, skill web-ui-multidevice

## Do
1. Shell: link `shell/ui-kit.css` (drop tokens.css), rebuild the header exactly like the preview (grid areas, phone stacking, short tab labels via `.long/.short`, tabs = `kit-seg kit-seg--lg`, tools = `kit-icon-btn`). Keep all P01 behaviour (fullscreen, tier menu, reload dot, rotate overlay, lazy iframe, postMessage).
2. luc-can onto the kit skeleton: `kit-app` with left card «Thí nghiệm», stage, right card «Số liệu» as in the preview tab 1. Map existing controls 1:1 (same ids/handlers where possible), using kit components; delete the old sidebar/graph-card/mini-bar/fsBtn chrome and their CSS. Keep the canvas, graph drawing, pins, keys, audio, embed hooks.
   - «Thêm» holds only: khối lượng, diện tích dù, F hl toggle, âm thanh (whatever of these exists). Remove any control the teacher never needs from the visible UI (list what you removed in the Log).
   - Right card: 4 readouts per the preview (per lane in split mode), chart segmented v(t)/F(t)/a(t), pin. «Cách đọc» pill on the graph header with copy.md text.
3. Deploy altitude (notes decision 5): slider «Độ cao bung dù» + draggable amber marker on the canvas ruler (pointer events on the canvas: hit-test the marker box, drag maps y → altitude via the renderer's own altitude→y transform; snap 50 m; clamp [200, h1−50]; disabled once the canopy is open) + stage button «Bung dù ngay» (kit-btn--warn, bottom-centre) visible only while a closed parachute is falling. All three drive the existing state (`S.autoH`, existing manual-deploy action). No physics edits.
4. Phones: drawers + stage pills as in the preview; primary action reachable without opening a drawer (stage pill or floating `kit-btn--primary`).
## Done when
- [x] `npm test` passes (fingerprints identical).
- [x] Playwright `test/luccan-kit.spec.mjs` at 667×375, 915×412, 1366×768, 1920×1080: no element overflows its card; every control label one line (scrollWidth ≤ clientWidth); no text below 11 px (computed font-size); header rules from P01 still pass.
- [x] Dragging the marker from 600 m to 400 m (mouse and touch) sets the slider to 400 m and the drop deploys at ≈ 400 m (read state); «Bung dù ngay» deploys immediately and then hides.
- [x] One contact sheet: desktop 1366 + 1920 + phone 667, mode 1 mid-fall and mode 2, next to the preview — same skeleton and components.
## Log
- Shell: header rebuilt from the preview on `ui-kit.css` (tabs = `kit-seg--lg`, tools = `kit-icon-btn`, icons from `assets/svg_ui/sprite.svg`); `shell/tokens.css` deleted, inline `sh-*` symbols removed, tier label text removed (icon only); all P01 behaviour kept (ids unchanged). `tools/release.mjs` now stamps `ui-kit.css` (was `tokens.css`) and luc-can's kit link.
- luc-can rebuilt on the kit skeleton: left card «Thí nghiệm» (mode lg seg → sub/env seg → selects A/B (mode 2) → «Độ cao thả» + «Độ cao bung dù» → «Hiển thị» chips → «Thêm» (khối lượng, diện tích dù, F hl, âm thanh) → foot Thả/Tạm dừng + step icon (only while paused) + reset icon); right card «Số liệu» (4 readouts per mode, «Đồ thị» header + «Cách đọc» pill → `kit-pop`, v/F/a seg, chart, legend, pin + clear). Phones: drawers via stage pills «Điều khiển»/«Số liệu» + a floating primary `Thả` on the stage; desktop <1100 px starts with the right card collapsed (reopen with pill «Số liệu»).
- Deploy altitude: slider + amber ruler marker (pill «Bung dù / 600 m», canvas pointer drag mouse+touch, snap 50 m, clamp [200, h1−50], hit area ≥ 44 px on touch) + «Bung dù ngay» (`kit-btn--warn`, bottom-centre, only while a closed parachute falls). While falling and not yet open, changing the altitude updates `lane.autoH` live (no reset); once the canopy opens slider/marker lock. Marker now shows the real deploy height (`deployH`) after a manual deploy (it used to keep showing autoH). Ruler width 112–150 px (was 88–130) so the marker label stays ≥ 10 px. Test hook `window.__lc`.
- Removed: sidebar/rail/graph-card/mini-bar chrome, fsBtn + fullscreen dialog (shell owns fullscreen; key F still posts to the shell, standalone F toggles fullscreen), «Phóng to đồ thị» (setBig), top «pill» mode caption, hint block with v_gh1/v_gh2 and the vacuum sentence (v_gh still drawn on the chart), the «1./2.» numbering in mode names, mode-2 «Hiển thị» extras none. Kept: step +0,1 s (as icon in the foot), keys Space/B/Esc, audio, pins, slow-mo.
- Kit additions: `kit-field` + `kit-select` (object pickers); `kit-readout__unit` min size = `--fs-group` (was 0,62 em → 8,7 px on small readouts, broke the ≥ 11 px rule).
- Tests: new `test/luccan-kit.spec.mjs` (layout audit at 667×375, 915×412, 1366×768, 1920×1080, 360×640 × 3 views, drag mouse + touch, «Bung dù ngay», `--layout` = quick part, `--shots dir`). `luccan-bugs.spec.mjs` and `ui-shell.spec.mjs` updated to the new DOM. `npm test`: 34 + fingerprints pass.
- Gotcha: `ui-shell.spec.mjs` "khi-dong nhận tier=low" fails here in the SwiftShader sandbox on the untouched baseline too (governor reads 3 fps and flips to auto); not caused by P08. Everything else in that spec passes (56).
- Not tried on real devices: touch drag on a physical phone (CDP touch events pass), Zalo/Facebook in-app browsers, iOS Safari drawers.
