Status: CLAIMED 2026-12-16T17:36Z
Needs: —
Touches: apps/khi-dong/src/ui/** (not flowlegend.js), apps/khi-dong/src/styles.css, apps/khi-dong/index.html, apps/khi-dong/src/main.js (UI wiring, particles removal), apps/khi-dong/src/state.js (view.colorBy default), apps/khi-dong/src/render/particles.js (delete), apps/khi-dong/test/** (UI expectations only)
Model: Sonnet 5.5 · medium — the preview + keep-list make it execution against a spec; P11 (high) catches misses
Chain: no
Deploy: no · Screenshots: ≤10, 1–2 contact sheets
Read: CLAUDE.md, docs/DESIGN.md, docs/spec/notes.md (round 2, decisions 3,4,6,7), docs/spec/copy.md, docs/preview/index.html#b (the target), apps/khi-dong/SPEC.md §8, skill web-ui-multidevice

## Do
1. Link `../../shell/ui-kit.css` (the bundle is served from `_site/apps/khi-dong/`). Re-lay the app on the kit skeleton like preview tab 2: left card «Thí nghiệm», dark stage (`kit-stage--dark`), right card «Số liệu». Delete the bottom dock, the top-left tool row and the gear/settings sheet; move what survives into the cards. Panels are LIGHT kit cards; only the chamber is dark.
2. Keep-list exactly as notes decision 4; remove everything else from the UI (readouts, settings, scenario/task panels, assumptions sheet stays reachable only via «Thêm» → «Giả thiết mô hình» if it exists). Record removed items in the Log.
3. Remove «Hạt»: FLOWS option, particles module init in main.js, `render/particles.js`, readouts branch. Hide `plane_glider` (add to picker HIDDEN). Floor already static: make sure nothing re-enables floor motion.
4. Flow colour wiring: state `view.colorBy` default 'speed'; chip «Màu tốc độ» toggles 'speed'/'none'; `flowlegend.mount(stage)` once, `setVisible(smoke on && colorBy==='speed')`. P10 implements the colouring in render/smoke.js reading `st.view.colorBy`.
5. «Cách đọc» pill top-right of the stage → `kit-pop` with copy.md text, hidden by default, closes on outside click/Esc.
6. Builder («Tự lắp ghép») on the kit: part tabs as `kit-seg` with one-line labels (no «Thâ/n»), part options as `kit-tiles` on light tiles so thumbnails are visible, sliders as `kit-slider`. Builder logic/catalog untouched.
7. Phones: drawers + pills as in the preview; «Tạm dừng gió» reachable without opening a drawer.
## Done when
- [ ] `npm test` passes (34 + fingerprints; update only UI-list expectations such as model counts).
- [ ] Playwright `test/khidong-kit.spec.mjs` at the 4 landscape viewports: no overflow/clipping in cards, labels one line, no font < 11 px, no element of the removed list in the DOM (grep by text: «Hạt», «Strouhal», «nhớt», «Archimedes», «nhiệt độ hãm», «Tàu lượn»), picker has no plane_glider/teardrop/capsule.
- [ ] Builder: every part tab label `scrollWidth ≤ clientWidth`; tile thumbnails have contrast (tile background light).
- [ ] Contact sheet desktop 1366/1920 + phone 667 (library, builder, «Cách đọc» open) next to preview #b.
## Log
