Status: DONE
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
- [x] Fingerprints at factor 1 identical; at sx=sy=sz=1,2: A scales ≈ 1,44×, C_D equal to factor-1 value, drag ≈ 1,44× (unit test in apps/khi-dong/test/stretch.test.mjs using the same stubs).
- [x] Wheels stay round (Playwright reads wheel node world scale = 1) at 1,3 × 0,8 × 1,1.
- [x] Builder mode untouched (its controls and results identical before/after: imgdiff of builder panel = 0 changed px).
## Log
- 2026-12-16: `src/ui/stretch.js` (new: scaleParts / evaluateStretched / curveStretched / withStretch + sliders «Dài / Rộng / Cao» 0,8–1,3 step 0,05, «Đặt lại»; ẩn ở chế độ tự lắp và mẫu không phải xe). `main.js`: khoá mô hình thêm stretch, `buildEntry` dựng bản kéo giãn (assemble) + giữ bản gốc `base` để lấy C_D, C_L; đổi stretch debounce 250 ms, giữ dòng khí cũ tới khi bake xong (không hoạt hình đổi mô hình). `modelview.js`: `setModel(model, inPlace)`; GLB khớp một lần trên mô hình gốc (`stretchBase`) rồi `setStretch` (Body_Shell × s, bánh giữ scale 1, trượt theo x/z). `charts.js`: snapshot/ghim mang theo stretch. `shell.js`: thêm dòng «Kéo giãn thân xe…» vào Giả thiết. Test mới `test/stretch.test.mjs` (4) → npm test 39 pass.
- Gotcha: xe đua hở bánh (race_f1) A chỉ ×1,29 khi 1,2³ vì bánh giữ cỡ và nhô ra khỏi thân; 5 xe còn lại ×1,42–1,43 (bánh cũng giữ cỡ). Test chấp nhận dải này. Trục: x = Dài, y = Cao, z = Rộng; thân co/giãn quanh mặt đất (đáy bánh), tâm x.
- Kiểm tra: Playwright 1366×768: 3 slider, A ×1,43, F_cản ×1,43, C_D 0,292 không đổi, bánh GLB scale đều (= hệ số khớp) ở 1,3×0,8×1,1, không lỗi console; panel «Tự lắp ghép» imgdiff với bản sạch = 0 px.
