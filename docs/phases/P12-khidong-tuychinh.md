Status: DONE
Needs: P09, P10
Touches: apps/khi-dong/src/ui/controls.js, apps/khi-dong/src/ui/shell.js (left-card layout only), apps/khi-dong/src/state.js (new view.arrowScale default only), apps/khi-dong/src/render/modelview.js (arrow scale only), apps/khi-dong/src/render/vectors.js (only if flow 'vectors' needs re-enabling), apps/khi-dong/test/khidong-kit.spec.mjs
Model: Sonnet 5.5 · medium — all state keys and renderers already exist; this is UI wiring against a precise list
Chain: ok
Deploy: no · Screenshots: ≤6, 1 contact sheet
Read: docs/preview/index.html#b, shell/ui-kit.css (kit-more, kit-slider, kit-chip, kit-seg), apps/khi-dong/src/ui/controls.js, `git show 5e9bdee:apps/khi-dong/src/ui/controls.js` (old sliders/labels for reference only)

## Why
Round-2 cut too much: the teacher still wants to tweak the smoke and arrows. Bring back a SMALL, curated set inside one closed disclosure so the front stays minimal. Rule of thumb: front = what every lesson uses; «Tuỳ chỉnh» = what the teacher tweaks sometimes; stays removed = university-level.

## Do
1. Left card order: mode seg → group chips → model tiles → Tốc độ gió → Góc tấn α → «Hiển thị» chips → Góc nhìn → **«Tuỳ chỉnh»** (`kit-more`, closed) → «Thêm» (`kit-more`, closed).
2. «Hiển thị» (front): chips «Dòng khói», «Màu tốc độ», «Vectơ lực», and the heatmap as a compact `kit-seg` «Bản đồ thân: Tắt · Áp suất · Ma sát» (one row, no separate big label). Góc nhìn stays a 3-button seg.
3. «Tuỳ chỉnh» contents (reuse the SAME state keys the old UI used; write back through the existing `setView`):
   - **Kiểu dòng khí** seg: «Khói» · «Mũi tên gió» · «Tắt» → `view.flow` 'smoke' | 'vectors' | 'off' (this is the old Vectơ field-arrow mode; the «Dòng khói» chip on the front stays in sync: on = 'smoke').
   - **Màu khói** 5 round swatches (Trắng, Đỏ, Xanh, Cam, Đa sắc) → `view.smokeColor`. Active only when «Màu tốc độ» is off; when «Màu tốc độ» is on, show them disabled with the hint «Đang tô theo tốc độ».
   - Sliders (`kit-slider`): **Độ đậm** `density` 0,1–1 · **Số dòng khói** `lines` 6–24 · **Độ trải** `smokeSpread` 0–2.
   - **Giá phun khói** seg «Mặt phẳng · Lưới 3D» → `rake`.
   - **Cỡ mũi tên lực** slider 0,5×–2× → new `view.arrowScale` (default 1); in modelview.js multiply `arrowLen` result by it. Applies to F cản / F nâng arrows only.
   - **Cận cảnh** as a 4th button in the Góc nhìn seg is NOT wanted; instead add camera presets «Cận cảnh» and «Phía sau» as two extra buttons inside «Tuỳ chỉnh → Góc nhìn thêm» (they already exist in scene.js presets).
   - **Đặt lại tuỳ chỉnh** button (`kit-btn`) → restore these defaults.
   - Persist these view keys in localStorage like the old SAVED_VIEW did (`smokeColor, density, smokeSpread, lines, rake, arrowScale`).
4. «Thêm» keeps: Môi trường (Ở mặt đất / Trên cao), Âm thanh. Add **Tốc độ phát** seg «0,25× · 0,5× · 1×» (the old playback-rate chips, only these three) → existing rate state.
5. Stays removed: probe, quality pickers, wisp, tunnel/shock toggles, scenarios/tasks, all university readouts. Do not bring them back.
6. Fix the overflow seen at 1920×1080: the last rows of the left card («Bản đồ thân») were hidden under the footer. After the changes: card body scrolls cleanly, footer never overlaps content (add `padding-bottom` equal to the footer height or a subtle top shadow on the footer), and at 1366×768 + 1920×1080 everything in front («Hiển thị» and «Góc nhìn») is visible WITHOUT scrolling (shrink the group chips to a single horizontally scrollable row if needed).
## Done when
- [ ] `npm test` passes (fingerprints identical).
- [ ] Playwright: at 1366×768 and 1920×1080 «Hiển thị» + «Góc nhìn» + footer are fully visible without scrolling and the footer rect does not intersect any control rect; opening «Tuỳ chỉnh» shows ≥ 9 controls, all one-line labels, none clipped.
- [ ] Each control changes state AND the picture: contact sheet of 6 states on one model (colour swatch Đỏ with Màu tốc độ off, density 0,3 vs 1, lines 8 vs 24, Mũi tên gió, arrowScale 2×, Lưới 3D); reload keeps the saved values; «Đặt lại tuỳ chỉnh» restores defaults.
- [ ] Font ≥ 11 px everywhere; no horizontal scroll at 667×375 (drawer layout).
## Log
- DONE: «Tuỳ chỉnh» (kit-more) in controls.js: Kiểu dòng khí, 5 swatch (disabled + hint khi Màu tốc độ bật), 4 slider, Giá phun, Cỡ mũi tên (view.arrowScale, modelview.js nhân arrowLen + re-apply khi đổi), Cận cảnh/Phía sau, Đặt lại; lưu localStorage `khidong.tuychinh.v1`. «Thêm» + Tốc độ phát. Heatmap seg «Bản đồ thân». Chip nhóm mô hình thành 1 hàng cuộn ngang (styles.css) để «Hiển thị»+«Góc nhìn» vừa 1366×768. Thêm `.kit-swatch*` vào shell/ui-kit.css. vectors.js không cần sửa (flow 'vectors' chạy sẵn). Spec test/khidong-kit.spec.mjs mở rộng; 9 trạng thái contact sheet đều đổi hình; reload giữ giá trị.
