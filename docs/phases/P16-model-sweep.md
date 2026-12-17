Status: ON-HOLD (chỉ chạy khi thầy gửi tên/ảnh model lỗi; giới hạn kiểm 3 model đó, không quét cả 21)
Needs: —
Touches: apps/khi-dong/src/ui/picker.js (HIDDEN set), apps/khi-dong/src/render/**, apps/khi-dong/test/model-sweep.spec.mjs (new), docs/spec/notes.md (findings)
Model: Sonnet 5.5 · medium — systematic sweep with objective checks, report-first
Chain: no
Deploy: no · Screenshots: ≤8 (contact sheets, 6 tiles each)
Read: apps/khi-dong/HANDOFF-flow.md, apps/khi-dong/SPEC.md (physics assumptions), docs/spec/notes.md (round 2)

## Why
The teacher saw a non-car model (plane / helicopter / rocket, exact one unknown) whose flow and forces looked badly wrong: the smoke/solver did not "cover" (wrap) the object. Find out which models, and why, with evidence. Physics cores are frozen: this phase reports; it only fixes in UI/render layers or hides a model.

## Do
1. For every library model shown in the picker (21): load it, at U = 20 m/s with α = 0°, 5°, 10°, and capture numeric facts via `window.__app` / the public flow API (no pixels needed):
   - assembled bbox vs the solver window `TUN` (x −2,7…3,0, y −0,8…0,8, `src/flow/plane.js`) and the 3D smoke volume; flag any part outside or touching an edge; flag objects whose span (z) is > 1,0 m while the flow is only a z = 0 slice (planes, helicopter, wings, cylinder).
   - forces: F cản, F nâng, C_D, C_L finite, C_D > 0, no NaN, lift sign matches α (positive for a wing at +α), values monotone with α for the wings; compare C_D with the model's `aerodata` reference (print both).
   - flow coverage: sample `flow.sample` on a 15×9 grid around the body; count samples where speed < 0,05 U that lie OUTSIDE the body silhouette (dead zones) and samples with speed > 1,2 U inside the body (leaks).
2. Top-view check with «Khói ngang» on: do the streamlines cover the full span (z within ±0,65 × span) and avoid passing through the body? Report per model.
3. Contact sheets: side view of the 6 worst models (smoke on) at 1366×768 — one sheet per 6 tiles.
4. Write `docs/spec/notes.md` «Model sweep»: a table of the 21 models × the checks, and for every failing model a one-line probable cause and where it lives (frozen core vs render/UI).
5. Fix only what lives outside frozen cores (e.g. smoke volume extents in `render/smoke.js`, camera framing, arrow placement, horizontal streamline extents). For a model that is broken in a frozen core (geom/library.js or flow), do NOT edit the core: add its id to the picker HIDDEN set so the teacher never shows a wrong model, and list it in the report for the manager.
## Done when
- [ ] `npm test` passes (fingerprints identical); `test/model-sweep.spec.mjs` runs the checks headless and passes for every model that stays in the picker.
- [ ] notes.md has the table; hidden models (if any) are listed with the reason.
- [ ] One contact sheet of before/after for any model fixed in render.
## Log
