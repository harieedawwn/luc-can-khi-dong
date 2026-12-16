# AI_MAP — open only the file you need

| To change | Open | Don't touch |
|---|---|---|
| Header, tabs, fullscreen, rotate overlay, reload, tier menu | `index.html`, `shell/shell.css`, `shell/shell.js` | anything in `apps/` |
| Palette / fonts | `shell/tokens.css` (+ the copied values in each app's CSS) | — |
| Build, version stamp, what gets deployed | `tools/release.mjs`, `.github/workflows/pages.yml` | — |
| 2D drop: UI, keys, sliders | `apps/luc-can/index.html`, `css/styles.css`, `js/main.js` | `js/physics.js`, `js/config.js` |
| 2D drop: drawing (sky, sprites, vectors, ruler) | `apps/luc-can/js/renderer.js` + `assets/sprites/rig-anchors.json` | `js/physics.js` |
| 2D drop: graph | `apps/luc-can/js/graph.js` | `js/physics.js` |
| 3D: panels, controls, layout | `apps/khi-dong/src/ui/*.js`, `src/styles.css` | `src/physics`, `src/flow`, `src/geom`, `src/config.js` |
| 3D: model display, GLB, heatmap colours, spinning parts | `apps/khi-dong/src/render/modelview.js`, `src/render/glb.js` | `src/geom/*` |
| 3D: scene, camera, lights, environment | `apps/khi-dong/src/render/scene.js` | — |
| 3D: quality ladder / tiers | `apps/khi-dong/src/quality.js`, `guessTier` in `src/main.js` | `src/flow/*` |
| 3D model list shown to user | `apps/khi-dong/src/ui/picker.js` (hide list) | `src/geom/library.js` |
| GLB metadata (axes, moving parts, refs) | `docs/source-docs/models-registry.json`, `qa_report_19_models.json` | — |
| Icons | `assets/svg_ui/manifest.json` → symbol id in `sprite.svg` | don't draw new SVGs |
