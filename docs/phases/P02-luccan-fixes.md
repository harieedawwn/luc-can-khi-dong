Status: CLAIMED 11:50Z 2026-12-16
Needs: P01
Touches: apps/luc-can/index.html, apps/luc-can/css/**, apps/luc-can/js/main.js, apps/luc-can/js/graph.js
Model: Sonnet 5.5 · medium — 8 precise fixes with clear pass criteria
Chain: ok
Deploy: no · Screenshots: ≤6, 1 contact sheet
Read: apps/luc-can/ARCHITECTURE.md, docs/source-docs/MASTER_SPEC.md §5, docs/spec/notes.md (findings), docs/DESIGN.md (Components, Bans), skill web-ui-multidevice

## Do
Fix MASTER_SPEC bugs 1, 2, 3, 4, 6, 7, 8, 9 (bug 5 is P03). Notes:
- #1 replace every glyph (▶ ↺ ⤢ ⤡ ✕ < > ☰ ▾ >| …) in index.html AND in strings set from main.js/graph.js with `<svg class="ic"><use href="../../assets/svg_ui/sprite.svg#ic-…"/></svg>` (pick ids from assets/svg_ui/manifest.json: play, pause, reset, expand/collapse, close, menu, chevron-down, step-forward, sidebar-collapse/expand, pin, pin-clear, parachute-deploy). Keep the visible Vietnamese words.
- #4 NBSP before units in every `fmt(..) + ' m'`-style string (`' m'`), plus `white-space:nowrap` on outputs.
- #8 keydown: ignore `e.repeat`, ignore when `#dlg` is open or focus is in input/select/textarea/contenteditable.
- #9 `#aSl` range follows the scenario: max = current h1 − 50 (step 50, min 200), re-clamp `S.autoH` when h1 changes; the label shows the clamped value. Physics untouched (main.js already clamps with `Math.min(S.autoH, S.h1 - 50)`).
- #7 portrait/small: works with the shell rotate overlay; standalone page must not break at 360×640 (no horizontal scroll).
- Restyle lightly to DESIGN tokens (copy values into the app CSS): Be Vietnam Pro from `../../shell/fonts/` (drop the Google Fonts link), cobalt primary, card radius/shadow. Keep layout and behaviour.
## Done when
- [ ] `grep -nP "[▶↺⤢⤡✕☰▾]|&lt;|&gt;\|" apps/luc-can/index.html apps/luc-can/js/*.js` finds no UI glyphs.
- [ ] Each of the 8 bugs checked by a Playwright assertion in `test/luccan-bugs.spec.mjs` (rects for 2/3/6, line count for 4, key events for 8, slider max after changing h for 9, overflow at 360×640 for 7) at 667×375 / 915×412 / 1366×768.
- [ ] `npm test` (fingerprints) passes.
## Log
