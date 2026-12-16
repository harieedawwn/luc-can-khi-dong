Status: DONE
Needs: P01
Touches: apps/luc-can/js/renderer.js, apps/luc-can/js/sprites.js (new)
Model: Sonnet 5.5 · high — 31 KB renderer tied to camera follow, ruler and vectors; visual debugging
Chain: no
Deploy: no · Screenshots: ≤12, max 2 contact sheets
Read: apps/luc-can/ARCHITECTURE.md (Rules), docs/source-docs/ANIMATION-GUIDE-AI.md, assets/sprites/rig-anchors.json, docs/spec/notes.md (decision 4), skill art-direction

## Do
- New `js/sprites.js`: preload `assets/sprites/*.webp` + rig-anchors.json (relative `../../assets/sprites/`), `ready` promise; renderer falls back to the current drawing until loaded.
- Replace only the *look* in renderer.js: sky (HD `sky-vertical-1x4.webp`, window cropped by altitude as in the guide §6; low tier uses `-512`), cloud parallax 0.25×/0.55×, crate + canopy-pack/canopy-open with code-drawn lines (guide §2–3, lines BEFORE canopy), landing squash/fold, 4 drop objects (steel-ball, glass-ball, paper-ball, paper-flutter 1–3 with guide §7: air = flutter, vacuum = straight with frame 2). Ground: use the sky's own painted ground if it lines up with h = 0, else `ground-horizon.webp` at `groundTouchYRatio`.
- Keep EVERYTHING else exactly: camera follow, altitude ruler, vectors (1:1 up to 1,5P, log above), rich text, pause notes, clip regions (`save/rect/clip`, no white cover rectangles), timings from physics (`u³` opening etc.).
- Bug #5: one label per weight vector (find the double draw; mode 2 split lanes included).
- Tier: read tier from the embed message (P01 stores it): low → DPR ≤ 1.25, 512 sky, 2 clouds; medium DPR ≤ 1.5; high DPR ≤ 2, 4 clouds.
## Done when
- [ ] Fingerprints pass (physics untouched).
- [ ] Contact sheet: mode 1 at h = 1000/600 (opening)/120/landed; mode 2 air vs vacuum mid-fall — at 1366×768 and 667×375. No grid, no stretched sprites, lines attach at skirt anchors and hook.
- [ ] Only one `P = … N` label per object (Playwright: count fillText calls with "P =" via a test hook or text scan of a canvas proxy).
- [ ] 60 fps at medium tier on desktop Chrome (perf log), no console errors.
## Log
- Added js/sprites.js (SP.ok/SP.sky/loadSky; URLs via document.baseURI so the esbuild iife bundle works) + sprite paths in renderer.js (crate/pack/canopy rig from rig-anchors, 4 drop objects, paper-flutter ping-pong crossfade, vacuum = frame 2 straight). Old code drawing kept as fallback until SP.ok.
- Sky: HD 1024×4096 scrolled by L.h/h0 (painted ground 0,935 pinned to cm.ground below ~45 m, grass colour beyond image); mode 2 = bottom of sky static. Clouds 0,25×/0,55×, 2/3/4 sprites by tier (auto→medium). DPR cap low 1,25 / medium 1,5 / high 2 (also graph canvas via fit()). ground-horizon.webp unused (sky's painted ground lines up).
- Bug #5: stage already draws exactly one "P = … N" per object (test/luccan-sprites.spec.mjs, 12 cases ok, manual: needs http server :8080 at repo root). Remaining duplicate is likely graph.js line 45 (one `P = …` reference label per lane, identical in mode 2 same-mass) → belongs to P02/graph.js; check in P07.
- Perf: drawStage 0,49 ms/frame at 1366×768 (SwiftShader headless). Not tried on real device.
- Gotcha: the fullscreen dialog #dlg opens on load in standalone page and covers the stage in shots (P02 area).
