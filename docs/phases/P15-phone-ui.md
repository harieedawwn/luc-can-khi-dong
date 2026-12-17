Status: TODO
Needs: P14
Touches: shell/ui-kit.css (phone block only), shell/shell.css, shell/shell.js, apps/luc-can/css/styles.css, apps/luc-can/index.html, apps/luc-can/js/main.js (UI wiring), apps/khi-dong/src/ui/shell.js, apps/khi-dong/src/ui/controls.js, apps/khi-dong/src/ui/readouts.js, apps/khi-dong/src/styles.css, test/**
Model: Sonnet 5.5 · medium — responsive tuning against measurable rules
Chain: no
Deploy: no · Screenshots: ≤8, 2 contact sheets
Read: docs/DESIGN.md, shell/ui-kit.css (phone block at the end), docs/preview/index.html (phone view: open with `#b`)

## Why
On a phone in landscape the UI is too big and covers the experiment. Goal: the experiment fills the screen, controls are small but easy to hit, and nothing ever covers the school name.

## Do (phones = `(max-height: 500px)`; test at 667×375, 740×360, 844×390, 915×412; also check 360×640 portrait still shows only the rotate overlay)
1. Smaller tokens in the phone block: `--header-h: 36px`, label 12 px, small 11 px (never below 11), hero numbers 20 px, `--pad: 8px`, `--ctl: 34px` for visual height. Keep a 44 px **hit area** (pseudo-element `::after{inset:-5px}` on buttons, seg buttons, chips, tiles, slider thumbs) — visually smaller, still easy to tap.
2. Header (36 px): title (font 13 px, one line), the two tabs as icon + short label, tools (reload, quality, fullscreen) as 34 px icon buttons; school name one line, right-most, font 10,5 px; the title may use `clamp` down to 11 px but never ellipsis. Nothing from either app overlaps this strip (the apps get `top: var(--kit-top)`).
3. Stage first: on phones the stage fills 100 % width and the full height under the header; both cards are drawers, closed by default, width `min(272px, 40vw)`, slide in with transform only; tapping the stage (or opening the other drawer) closes an open drawer; drawers never cover the school name or header.
4. Always-on mini HUD on the stage so the right drawer is optional: khi-dong shows one small pill top-left «F cản 10,1 N · F nâng 0,0 N» (font 12 px, translucent), luc-can keeps its live h/v labels (shrink to 12 px). Pills for drawers: «Điều khiển» bottom-left, «Số liệu» bottom-right, 30 px tall, font 11 px; «Cách đọc» becomes a 32 px round «?» icon button.
5. Primary action reachable without a drawer: one 44 px round floating button bottom-centre-right (play/pause for khi-dong, Thả/Tạm dừng for luc-can; «Bung dù ngay» stays amber and sits above it). Reset is inside the drawer.
6. Inside drawers: sliders and chips are denser (row gap 6 px), model tiles 2 per row with 12 px names, group chips in one horizontally scrollable row with a fade at the edge. No horizontal scroll of the page at any phone size.
7. Desktop/tablet (min-height > 500 px) must stay exactly as before: imgdiff of the desktop shots before/after = 0 changed px.
## Done when
- [ ] Playwright at the 4 phone viewports: stage rect ≥ 92 % of viewport width and ≥ (viewport height − 36 px − 4 px) tall; no element rect intersects the header rect except the header's own children; every interactive element's rect ≥ 30×30 and has a ≥ 44×44 hit box (`::after` inset ≥ −5px or rect itself ≥ 44); computed font sizes ≥ 11 px; school name `scrollWidth ≤ clientWidth` and not covered (elementFromPoint at its centre is itself).
- [ ] Drawers: closed by default; open/close by pill, by tapping the stage and by Esc; width ≤ 42 % of viewport.
- [ ] Contact sheets: luc-can mode 1 + mode 2, khi-dong library + builder, drawers open/closed, at 667×375 and 844×390; desktop imgdiff = 0.
## Log
