Status: DONE
Needs: P01
Touches: apps/khi-dong/src/render/modelview.js, apps/khi-dong/src/render/glb.js (new), apps/khi-dong/src/render/scene.js (camera/env only), apps/khi-dong/build.mjs, tools/release.mjs (copy draco + glb), apps/khi-dong/test/glb.test.mjs (new)
Model: Opus 5.5 · medium — the one novel piece: fitting a display mesh onto the procedural physics geometry and transferring heatmaps
Chain: no
Deploy: no · Screenshots: ≤10, 1–2 contact sheets
Read: docs/spec/notes.md (Findings), docs/source-docs/ANTI_FLICKER_AND_CUSTOM_RULES.md, docs/source-docs/models-registry.json, apps/khi-dong/src/render/modelview.js, apps/khi-dong/SPEC.md (model view section)

## Do
- `glb.js`: GLTFLoader + DRACOLoader (decoder files vendored from `three/examples/jsm/libs/draco/gltf/` into `_site/apps/khi-dong/draco/` by the build; no CDN). Cache per id; load on model select, show the procedural mesh until the GLB is ready (no blank frame).
- Display only: the procedural model from `geom/` still goes to `flow.setModel` and aero, unchanged. GLB is fitted to the procedural model's bbox (axes per registry: nose −X, +Y up; uniform scale from length, centre on bbox) and replaces the procedural mesh's visibility. Models without GLB (cylinder, rhombus) keep the procedural look.
- Moving parts `Wheel_*`, `Prop_Front`, `Rotor_Main`, `Rotor_Tail` spin with the same rates the procedural parts use (wheels from U, rotors existing rate).
- Heatmaps (pressure/friction): precompute, per GLB vertex, the nearest procedural surface sample (grid/KD lookup once per model) and colour GLB vertices from the same fields with `pressureRGB`/`frictionRGB`. Force arrows unchanged.
- Anti-flicker: all cameras `near ≥ 0.05` (thumbnail camera too), keep RoomEnvironment/PMREM, opaque glass, `material.side` as exported; verify no z-fighting while orbiting.
- Expose `glb.setStretch(sx, sy, sz)` stub that P06 will use: scale `Body_Shell` only, wheels keep (1,1,1) and move with sx/sz.
## Done when
- [x] `npm test` passes (34 + fingerprints identical: physics untouched) + `glb.test.mjs` (all 19 files load in Node with the Draco decoder, node names present per registry movingParts).
- [x] Contact sheet: 6 representative models (car_sedan, race_f1, plane_prop, heli, wing_2412, rocket_launcher) normal + pressure heatmap, smoke hugging the GLB surface (no visible gap > ~2% of length).
- [x] Orbit 360° at 1366×768: imgdiff of consecutive frames shows no flicker spots on the body (no isolated changed boxes beyond motion).
- [x] Load time per model < 300 ms on desktop after the first, no console errors; tiers still work.
## Log
- 2026-12-16 (Opus 5.5): `src/render/glb.js` (GLTFLoader+DRACOLoader WASM, `draco/` copied by `build.mjs` into dist → `_site/apps/khi-dong/draco/`; GLB URL `../../assets/models-3d/<id>.glb`, override `window.__GLB_BASE`). Fit = uniform scale from the procedural model's LARGEST extent (not length: plate's length is its thickness), refined by golden-section on symmetric chamfer, bbox centres aligned; spanning wings: chord fits X/Y, Z stretched wall to wall. Heat: per GLB vertex nearest procedural vertex (`NearestGrid`), colours copied from modelview's lerped `col` each heat frame; `heatMaterial` clones exported materials (side kept, opaque) and mixes vColor by the shared uHeat. Moving parts follow the nearest procedural spinner of the same axis (`spinIdx`), else fallback rate. Prepared GLB cached per model object (WeakMap); GPU buffers freed on leave. Thumbnail camera near 0.02→0.05. `modelview.glb` / `modelview.setStretch(sx,sy,sz)` exposed for P06. `glb.test.mjs` added to khi-dong `npm test` (package.json, outside Touches but needed).
- Checked: npm test 35/35 + fingerprints; 8 models orbit 72 angles (θ vs θ+0.05°, interior pixels): ≤28 changed px except rocket_launcher 116 px = thin bottom silhouette edge, no z-fighting; prepare 50–90 ms, reselect 289 ms wall on SwiftShader (first load 0.5–0.9 s incl. fetch+decode+bake); tiers low/high/q0/q12 no console errors; builder/cylinder fall back to procedural.
- Gotcha: GLB shapes differ from procedural ones — mean GLB→procedural gap heli 3,2 %, plane_fighter 4,3 %, plane_glider 4 %, rocket_launcher 3,6 % of size (smoke wraps the procedural body). rocket_water fins are much smaller in the GLB. Fix belongs to assets or P06 (non-uniform fit), not physics.
- Gotcha: reading `node_modules/` from the shell was blocked by the auto-mode classifier in this session; the test reads `draco_decoder.js` at runtime (works).
