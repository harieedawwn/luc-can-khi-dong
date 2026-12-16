# CLAUDE.md — LỰC CẢN KHÔNG KHÍ & KHÍ ĐỘNG HỌC (Vật lí 10 KNTT)

One web app for teacher Trần Tấn Quốc (THPT Trần Quốc Toản, Đồng Tháp). A shell page hosts two existing, teacher-approved
simulators in same-origin iframes: `apps/luc-can` (2D: free fall / drop compare / parachute) and `apps/khi-dong` (3D wind tunnel + builder).
Spec: `docs/source-docs/MASTER_SPEC.md` + decisions in `docs/spec/notes.md` (notes win on conflict). Look: `docs/DESIGN.md`. Map: `docs/AI_MAP.md`.

## Hard rules
- **Physics cores are frozen.** Never edit `apps/khi-dong/src/{physics,flow,geom}/**`, `apps/khi-dong/src/config.js`,
  `apps/luc-can/js/{physics,config}.js`. Wrap, configure or hide from outside (UI, render, embed hooks). If a phase truly needs a core change, stop and report.
- Keep every approved behaviour of both apps (read their `SPEC.md` / `ARCHITECTURE.md` before touching a module). No gamification, no grids behind sims, Vietnamese decimal comma, header title on ONE line, `TRƯỜNG THPT TRẦN QUỐC TOẢN (ĐỒNG THÁP)` never wraps and nothing overlaps it.
- One design system: `shell/ui-kit.css` (`kit-*` classes + tokens) is linked by the shell and both apps; it is the ONLY shared CSS. Build UI from kit components, never invent new colours/sizes. Approved look: `docs/preview/index.html`. Shell ↔ app talk only through `postMessage` (`docs/spec/notes.md#protocol`).
- Remove what the teacher doesn't use instead of hiding it behind toggles (`docs/spec/notes.md` round 2). UI text comes from `docs/spec/copy.md`.
- Release output is built by CI (`.github/workflows/pages.yml` → `npm run build` → `_site/`). Never commit `_site/` or `apps/*/dist/`.

## Commands (repo root)
```bash
npm ci --prefix apps/khi-dong                  # three + esbuild
npm run build                                  # tools/release.mjs → _site/ (both apps + shell + assets + version.json)
npm test > /tmp/t.log 2>&1; grep -E "^not ok|^# (pass|fail)" /tmp/t.log   # khi-dong 34 tests (~2 min) + physics fingerprints
npx http-server _site -p 8080 -s &             # or: python3 -m http.server -d _site 8080 &
```
khi-dong tools (shots, perf, SwiftShader notes): `apps/khi-dong/CLAUDE.md`. Ignore its old TASK.md/PROGRESS.md workflow.

## Code map
- `index.html`, `shell/` — shell: header, 2 tabs, iframe host, fullscreen, rotate overlay, reload-new-version, quality tier.
- `shell/ui-kit.css` — tokens + kit components (pre-written by the manager; extend only with new `kit-*` rules in the same style).
- `apps/luc-can/` — vanilla ES modules; `js/main.js` state+UI, `js/renderer.js` canvas stage, `js/graph.js` charts.
- `apps/khi-dong/` — esbuild bundle of `src/main.js`; UI in `src/ui/`, 3D in `src/render/`, quality governor `src/quality.js`.
- `assets/` — `models-3d/*.glb` (Draco), `sprites/*.webp` + `rig-anchors.json`, `svg_ui/sprite.svg` (`#ic-*`), `svg_models/sprite.svg` (`#mdl-*`), `png_illustrated/`.
- `tools/release.mjs` build; `tools/contact_sheet.py`, `tools/imgdiff.py`, `tools/qa-fixture.ts`, `tools/ci-fail.sh` (CI log after push).

## Screenshots (token rule)
Never Read single screenshots: tile each check round with `tools/contact_sheet.py` (crop to the changed area) and Read only the sheet.
"Unchanged" = `tools/imgdiff.py before after` with `before` shot from the clean checkout before your first edit. Run servers in the background; kill any command running > 3 min.
Test viewports: 667×375, 915×412, 1366×768, 1920×1080 (+ 390×844 portrait for the rotate overlay).

## Compact instructions
Keep: current phase id + Done-when status, files touched, failing test names. Drop: logs, screenshots, file dumps.
