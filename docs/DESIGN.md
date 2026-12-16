# DESIGN — one lab, two experiments (round 2, locked 2026-12-17)

Source of truth: `shell/ui-kit.css` (tokens + `kit-*` components) and the approved preview `docs/preview/index.html`
(open it with any static server at /docs/preview/; `#b` = tab 2, `#pop` = popover). Copy: `docs/spec/copy.md`.

## Concept
Bright, calm lab bench; the experiment is the hero. Light cards on `--bg` frame the stage. The 3D chamber is the one dark window
(smoke and colours glow there); the 2D drop keeps its painted sky. Both tabs share the same skeleton so the teacher learns it once.

## Skeleton (both tabs, identical)
- Header (shell): title · two big tabs (segmented, active = cobalt fill) · tools (reload, quality, fullscreen) · school name right-most.
  Phones: title and school stack in two single lines at the left, tabs use short labels.
- Left card «Thí nghiệm»: mode segmented (large) → what to test (sub-mode / object / model tiles) → 2–3 sliders → «Hiển thị» chips → «Thêm» (closed) ; footer: primary action (grows) + reset icon.
- Stage: only the phenomenon + its own instruments (ruler, deploy marker, legend, «Cách đọc» pill, «Bung dù ngay»). No toolbars on the stage.
- Right card «Số liệu»: 2 hero readouts + 2 small, chart with a segmented switch, pin/compare. Collapsible to give the stage the room.
- Phones/short screens: both cards are drawers; stage pills «Điều khiển» / «Số liệu» open them.

## Rules
- Fluid sizes from kit tokens (13–16 px labels, 23–29 px hero numbers on 1366–1920). Nothing below `--fs-small`. Touch targets ≥ 44 px on coarse pointers.
- Every label on one line; shorten words rather than wrap or ellipsis in controls.
- Numbers: decimal comma, NBSP before units, `kit-num` (mono, tabular).
- Colour only from tokens. Physics colours: P red, F cản amber, F nâng green, F hl violet. Flow speed map: blue → near-white → orange-red.
- Icons from `assets/svg_ui/sprite.svg`; no Unicode glyph icons, no emoji.
- Motion: transform/opacity only, ≤ 200 ms, none when reduced motion.

## Bans
Gamification; grids/dots behind stages; long theory panels; gear menus inside apps; a bottom dock; dark panels outside the chamber; university-level quantities on screen; particles; moving floor.
