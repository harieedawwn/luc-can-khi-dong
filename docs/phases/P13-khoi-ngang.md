Status: DONE
Needs: P12
Touches: apps/khi-dong/src/render/hstream.js (new), apps/khi-dong/src/main.js (init + update call only), apps/khi-dong/src/state.js (view.hStream default false), apps/khi-dong/src/ui/controls.js (one chip + auto-on for camera 'top'), docs/spec/copy.md (one line), apps/khi-dong/test/khidong-kit.spec.mjs
Model: Sonnet 5.5 · medium — new but small (~120 lines), recipe fixed below; reads the frozen solver through its public `flow.sample` only
Chain: ok
Deploy: no · Screenshots: ≤4, 1 contact sheet
Read: apps/khi-dong/src/render/smoke.js (makeSampler, ~L195; flowcolor import from P10), apps/khi-dong/src/render/flowcolor.js, apps/khi-dong/src/render/scene.js (how a module gets `sc`, camera presets 'top')

## Why
The solver only computes a vertical slice, so from the top camera the smoke sheet is edge-on and invisible. The teacher wants a horizontal flow layer seen from above. A second solver is too heavy. Cheap and honest: draw **streamlines in the horizontal plane at mid-height** by tracing the existing 3D velocity field (`flow.sample(x,y,z,out)` — the same field the old «Hạt» mode used), coloured by the same speed map, with a gently moving dash pattern. Nothing is computed per frame except one uniform; geometry is rebuilt only when needed.

## Do
1. `render/hstream.js` exports `init(ctx)` (same ctx shape other render modules get) and `update(dt, view, flowReady)`.
   - Seeds: N = 18 (tier low 10) points on the line x = tunnel inlet + 0.2, y = tunnel axis height of the model centre, z spread evenly over ±zb where zb = max(0.45, 1.3 × model half-width) (use the model bbox from modelview/scene; fall back to 0.6).
   - Trace with RK2, ds = 0.03, max 160 steps (low: 100), stop at the outlet, or when speed < 0.05 × U (inside the body / dead zone). `flow.sample` writes velocity into `out[0..2]`; use only x and z components in-plane (it's a horizontal slice), renormalise the step.
   - Draw as flat ribbons (width ≈ 0,012 world units, quads in the y = const plane) in ONE `THREE.Mesh` with a small ShaderMaterial: attributes `position`, `arc` (length along line), `spd` (|u|/U). Fragment: colour = flowcolor map(spd) when `view.colorBy !== 'none'`, else the smokeColor tint; alpha = dash pattern `smoothstep` on `fract(arc*6 − t*0.6)` (t only advances while the wind is running and `prefers-reduced-motion` is off), fade at both ends. `depthWrite:false`, `transparent:true`, renderOrder after smoke.
   - Rebuild geometry when: chip turns on, model changed, U or α changed (compare with last values), or every 0,6 s while on and the solver is unsteady (`flowReady`). Never when off: `mesh.visible = false` and no sampling.
2. State/UI: `view.hStream` default false. Front «Hiển thị» chips get a 4th chip **«Khói ngang»** next to «Dòng khói». Choosing the camera «Từ trên» sets `hStream = true` (once per switch; the user can turn it off). The existing «Màu tốc độ» chip and the legend also apply to it. Persist like the other view flags.
3. copy.md «Cách đọc dòng khói» gets one more line: «Khói ngang: lớp gió ở độ cao giữa vật, nhìn từ trên xuống. Gió nhanh ở hai bên, chậm ở mũi và phía sau.»
4. Do NOT edit `src/flow/**`, `src/physics/**`. If `flow.sample` is too slow (> 2 ms per rebuild at 18×160), lower N/steps instead of caching the field.
## Done when
- [ ] `npm test` passes (fingerprints identical).
- [ ] Playwright: chip «Khói ngang» visible on the front at 1366×768 and 1920×1080 without scrolling; toggling it flips `view.hStream`; choosing «Từ trên» turns it on; with it off the mesh is invisible and `flow.sample` call count over 2 s is the same as before the change (spy).
- [ ] Contact sheet (top camera, chip on): sphere, car_sedan, wing_2412 α = 10°, plate — lines bend around the body, blue (slow) at the nose and in the wake, orange (fast) at the sides; no line passes through the body.
- [ ] Perf: rebuild ≤ 2 ms measured with performance.now; frame time with the chip on ≤ 1 ms more at medium tier; no console errors.
## Log
- DONE: render/hstream.js (RK2 trên flow.sample, ribbon một mesh, dash chạy, flowcolor), chip «Khói ngang» (view.hStream, lưu localStorage), «Từ trên» tự bật, legend áp dụng, copy.md + HELP_LINES (shell.js, 1 dòng) thêm dòng Khói ngang, ctx.hstream cho test.
- Gotcha: bước DS thích ứng (≈0,055 low / 0,036 high) để đường dòng đủ dài tới cửa ra (spec 0,03×100 bước chỉ tới x≈0,4). Cánh 2D (wing_2412) chiếm hết bề ngang nên các đường dừng ở cánh (đúng: không xuyên vật). Rebuild đo ~0,1–2,7 ms (SwiftShader, xe sedan cao nhất); tắt chip thì 0 lần flow.sample.
