Status: CLAIMED 12:15Z 2026-12-16
Needs: P04, P05
Touches: apps/khi-dong/src/ui/** (size controls), apps/khi-dong/src/render/glb.js, apps/khi-dong/src/render/modelview.js, apps/khi-dong/src/main.js (model build hook only)
Model: Sonnet 5.5 · high — couples display, flow bake and aero numbers; precise spec below
Chain: no
Deploy: no · Screenshots: ≤6, 1 contact sheet
Read: docs/spec/notes.md (decision 3), docs/source-docs/ANTI_FLICKER_AND_CUSTOM_RULES.md §3, apps/khi-dong/src/main.js (model build path ~L70–100)

## Do
For the 6 car-type models only: Tier-2 sliders «Dài» / «Rộng» / «Cao» (0,8–1,3, step 0,05, default 1, reset button; hidden for other models and in builder mode).
- WHEN a factor changes THE SYSTEM SHALL scale the procedural parts (copy, never mutate library output) by (sx, sy, sz) in main.js's build path before `assemble`, so frontal area and the flow bake follow the new shape (existing code computes A from geometry).
- C_D, C_L SHALL be taken from the unstretched model at the same U, α (compute both; use the unstretched coefficients, the stretched area). Implement in the UI/main layer, not in `src/physics`.
- GLB: `Body_Shell` scaled (sx, sy, sz); wheels keep scale 1, their positions follow sx (x) and sz (track), wheel bottom stays on y = 0.
- «Giả thiết mô hình» panel gets one line: «Kéo giãn thân xe: giữ nguyên C_D của mẫu gốc; diện tích chính diện A và dòng khí tính lại theo kích thước mới.»
- Debounce rebake (≥ 250 ms after the last change); keep the old flow until the new bake is ready.
## Done when
- [ ] Fingerprints at factor 1 identical; at sx=sy=sz=1,2: A scales ≈ 1,44×, C_D equal to factor-1 value, drag ≈ 1,44× (unit test in apps/khi-dong/test/stretch.test.mjs using the same stubs).
- [ ] Wheels stay round (Playwright reads wheel node world scale = 1) at 1,3 × 0,8 × 1,1.
- [ ] Builder mode untouched (its controls and results identical before/after: imgdiff of builder panel = 0 changed px).
## Log
