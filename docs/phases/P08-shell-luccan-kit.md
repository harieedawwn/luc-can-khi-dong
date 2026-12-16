Status: CLAIMED 2026-12-16T17:30Z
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
- [ ] `npm test` passes (fingerprints identical).
- [ ] Playwright `test/luccan-kit.spec.mjs` at 667×375, 915×412, 1366×768, 1920×1080: no element overflows its card; every control label one line (scrollWidth ≤ clientWidth); no text below 11 px (computed font-size); header rules from P01 still pass.
- [ ] Dragging the marker from 600 m to 400 m (mouse and touch) sets the slider to 400 m and the drop deploys at ≈ 400 m (read state); «Bung dù ngay» deploys immediately and then hides.
- [ ] One contact sheet: desktop 1366 + 1920 + phone 667, mode 1 mid-fall and mode 2, next to the preview — same skeleton and components.
## Log
