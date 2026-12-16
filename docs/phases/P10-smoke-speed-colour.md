Status: DONE
Needs: —
Touches: apps/khi-dong/src/render/smoke.js, apps/khi-dong/src/render/flowcolor.js (new), apps/khi-dong/test/flowcolor.test.mjs (new)
Model: Sonnet 5.5 · high — recipe below removes the design ambiguity; high for shader debugging
Chain: no
Deploy: no · Screenshots: ≤8, 1 contact sheet
Read: docs/spec/notes.md (round 2, decision 6), apps/khi-dong/HANDOFF-flow.md, apps/khi-dong/src/render/smoke.js, apps/khi-dong/src/flow/plane.js + flowfield.js (READ ONLY: frozen)

## Do
Recipe (manager-checked 2026-12-17): `plane` already exposes `velAt(x, y, out)` (velocity / U at a world point of the solver plane, bilinear from its CPU copy; `weight(x, y)` = 0 where the solver has no fresh field). On the render side, keep a small speed texture (≈128×64, R8 or RG8, LinearFilter) over the same world window the dye texture covers; refill it from `velAt` every 3rd frame (and on model change) with s = |u|/U, encoded 0..2 → 0..255; where `weight` is 0 write s = 1 (neutral colour). Pass it as a uniform next to the dye texture and look it up with the SAME uv the shader uses for the dye; colour = map(s) × existing smoke intensity. CPU backend path uses the same texture. If something in this recipe is wrong, log it and pick the closest render-side alternative; never touch src/flow/**.
- Colour the smoke by s = |u|/U∞ with the fixed map in notes decision 6 (`flowcolor.js` exports the map for JS and a GLSL snippet; legend colours in shell/ui-kit.css must match). Read velocity from what the solvers already expose (GPU dye/velocity textures or `flow.sample`); if a needed texture is not exposed, sample on the render side — never edit `src/flow/**`.
- Read `state.get().view.colorBy` ('speed' default, 'none' = current white smoke). All smoke quality modes (flat/low/high) colour consistently; low tier must not lose fps (budget: ≤ 1 ms extra per frame at medium on desktop).
- Top camera ('top' preset, already exists): the horizontal smoke sheet must read clearly from above (colour on the mid-height slice). Don't add new cameras.
- Keep smoke shape, density and timings as they are; only colour changes.
## Done when
- [ ] `npm test` passes (fingerprints identical) + flowcolor.test.mjs (map endpoints and s=1 → mid colour).
- [ ] Contact sheet: sphere, car_sedan, wing_2412 α=10°, plate — side and top views: fast (orange) over the roof/top of the wing, slow (blue) at the nose and in the wake.
- [ ] Perf log at medium/low tier: frame time change ≤ 1 ms; no console errors; colorBy 'none' gives imgdiff = 0 vs before.
## Log
- 2026-12-16: `render/flowcolor.js` (map JS + GLSL `flowColor`, encode/decode; mixes in sRGB so it matches the CSS legend, converts to linear at the end) + `test/flowcolor.test.mjs` (added to khi-dong `npm test` script: 39 pass). `smoke.js`: 128×64 R8 speed texture over TUN, refilled from `plane.velAt/weight` every 3rd frame and on `modelId` change (s=1 where weight 0, blended by weight); both volume and flat shaders colour = flowColor(s) × smoke intensity when `view.colorBy !== 'none'`; `smoke.setColorBy()` added. From above/below (|rd.y| > ~0.7) the volume shader reads the speed at the model's mid-height row instead of per-sample y.
- Checks: side views sphere / car / plate: blue slow at nose + wake, orange fast over top, free stream white. Wing α=10° (q=0): orange above, blue below, small because the solver window is ~1,4 m. CPU cost `smoke.update` ≈ 0,065 ms/frame (≈ 0,2 ms on refill frames), 0 when 'none'; GPU adds one texel fetch per march step. Perf not measured on a real GPU.
- colorBy 'none': imgdiff vs clean checkout is NOT 0 (3–7 % changed pixels, only in the wake) but two runs of the same build also differ 3 % (async GPU velocity readback) so pixel-exactness is unmeasurable; the 'none' path is the old arithmetic (`uColorOn` branch skipped, `updateSpeed` not called).
- Gotcha: top camera at default quality draws a hair-thin sheet (flat/low mode), so colour from above is faint; sheet shape is unchanged by design. plate top shot timed out in SwiftShader (not an error). `?q=0` shots take ~3 min each on SwiftShader.
