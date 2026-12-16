# DESIGN — Hybrid Light-Dark lab shell (locked)

Reference: `docs/reference/ui_mockup_concept4.jpg` (follow it for layout and mood, the spec wins on text rules: see `docs/spec/notes.md#mockup-vs-spec`).
Tokens: `shell/tokens.css`. Apps copy the values they use into their own CSS (no cross-iframe imports).

## Concept
A bright, projector-friendly frosted-glass lab bench around one dark observation window. Light everywhere the teacher clicks;
dark only inside the 3D wind-tunnel chamber so smoke, streamlines and heatmaps glow. The 2D drop sim keeps its painted Gouache sky (no dark).
Signature interaction: the two big top tabs; the indicator slides between them (transform only, 200 ms).

## Layout
- Header (height `--header-h`), one row, three zones: [title, one line, never wraps] · [2 big tabs, centred] · [tools cluster | school name].
  Tools cluster (Reload, Quality, Fullscreen) sits **left of** the school name with a 1px divider; the school name is the right-most item,
  `white-space:nowrap; flex-shrink:0`. Title may shrink its font (clamp) but stays one line; below ~900 px tabs show icon + short label.
- Body: full-bleed iframe area under the header, `--gap` padding, iframe card radius `--r-card`.
- Inside khi-dong: left control card, centre dark chamber, right data card (mockup). Tier 1 controls always visible; Tier 2 (advanced, size/builder, camera) opens in place without covering the chamber and is never hidden by default on desktop.
- Phones: landscape only (rotate overlay in portrait). Header 44 px; panels become drawers/sheets as each app already does.

## Type
Be Vietnam Pro (self-hosted, vi + latin) for UI; JetBrains Mono for numbers (khi-dong already ships it). Title 800 uppercase, tabs 700, body 500.
Numbers: decimal comma, thin no-break space as thousands separator, unit after a no-break space (`45,0 m/s`, `1 200 m`).

## Components
- Big tab: pill segmented control, height ≥ 48 px desktop / 40 px phone, active = `--accent` fill + white text + `--shadow-lift`.
- Buttons: primary cobalt fill; secondary white with `--line` border; icon buttons 44×44 with a 22–24 px SVG from `assets/svg_ui/sprite.svg` (`<svg><use href="…#ic-name"/></svg>`). No Unicode glyph icons anywhere (⤢ ✕ ↺ ▶ ☰ ▾ < > …).
- Cards: `--card` + `backdrop-filter: blur(var(--card-blur))` with a solid fallback (`@supports not (backdrop-filter…)` → `--card-solid`); low tier also uses the solid fallback.
- Sliders: cobalt fill, white thumb with ring, value right-aligned in mono.

## Bans
Gamification (scores, badges, levels), grids/dots behind any simulation stage, long lesson popups, background music, gradients as decoration on text,
glassmorphism stacked on glassmorphism, emoji as icons, colours outside tokens, idle animation loops, animating layout properties.
