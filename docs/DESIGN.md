# DESIGN — Hybrid Light-Dark lab shell (locked)

Reference: `docs/reference/ui_mockup_concept4.jpg` (follow it for layout and mood, the spec wins on text rules: see `docs/spec/notes.md#mockup-vs-spec`).
Tokens: `shell/tokens.css`. Apps copy the values they use into their own CSS (no cross-iframe imports).

## Concept
A bright, projector-friendly frosted-glass lab bench around one dark observation window. Light everywhere the teacher clicks;
dark only inside the 3D wind-tunnel chamber so smoke, streamlines and heatmaps glow. The 2D drop sim keeps its painted Gouache sky (no dark).
Signature interaction: the two big top tabs; the indicator slides between them (transform only, 200 ms).

## Layout (v3 — Bước 2/3)
- Header **48 px**, one row: [title 14 px, one line] · [pill 2 tabs, 34 px high, 13 px text, stroke icons 16 px `currentColor`, no icon backplates] · [tools 32×32: Reload · Quality (short label Tự động / Nhẹ / Vừa / Cao) · Fullscreen | school name 11.5 px, `nowrap`, right-most from 1024 px].
  Below 1024 px the school name stacks under the title; tab labels shorten (< 1180 px) then become icon-only (< 640 px).
- Body: iframe flush under the header (`margin 0; radius 0; no shadow`), no nested frame.
- luc-can: left 236 px | stage | graph 272 px. Each side column collapses to a **32 px rail** (never a floating button over the stage). Graph rail is the default below 1150 px width or on short landscape phones (stage ≥ 75 %, ~88–90 % on phones); on short screens both columns open as drawers.
- khi-dong: dark-glass floating panels over the chamber (`rgba(15,23,42,.80)` + blur 10 px + 1 px `rgba(255,255,255,.12)`): left 228 px (library / builder), right 236 px (F cản `#F59E0B`, F nâng `#38BDF8`, CD / CL badges; advanced numbers under “Thêm số đo”), bottom **dock ≈ 48 px** (Tốc độ gió · Góc tấn α · Tạm dừng · Thêm). Short landscape phones (`data-layout="land"`) start with both columns collapsed to 32 px edge buttons.
- Quality is chosen once, in the header. khi-dong Settings has no “Đồ hoạ” section.
- Note shown in the ⓘ popover and its tooltip: “Dòng khí mô phỏng trên lát cắt 2D qua tâm; lực tính từ tương quan thực nghiệm (hiển thị làm chậm để quan sát).”
- Phones: landscape only (rotate overlay in portrait).

## Type
Be Vietnam Pro 400/500/600/700 (+800 for titles, self-hosted vi + latin); JetBrains Mono for khi-dong numbers. Control labels 12–13 px / 500, group titles 11 px uppercase `letter-spacing .09em`, live numbers 14–16 px / 600 with `font-variant-numeric: tabular-nums`.
Numbers: decimal comma, thin no-break space as thousands separator, unit after a no-break space (`45,0 m/s`, `1 200 m`).

## Components
- Tab: pill segmented control 34 px, active = `--accent` fill + white text/icon (icons are `stroke=currentColor`).
- Buttons: primary cobalt fill; secondary white with `--line` border; icon buttons 32×32 (touch hit area extended with `::after`) with a 16 px SVG (`<svg><use href="…#ic-name"/></svg>`). No Unicode glyph icons anywhere (⤢ ✕ ↺ ▶ ☰ ▾ < > …).
- Cards: `--card` + `backdrop-filter: blur(var(--card-blur))` with a solid fallback (`@supports not (backdrop-filter…)` → `--card-solid`); low tier also uses the solid fallback.
- Sliders: cobalt fill, white thumb with ring, value right-aligned in mono.

## Bans
Gamification (scores, badges, levels), grids/dots behind any simulation stage, long lesson popups, background music, gradients as decoration on text,
glassmorphism stacked on glassmorphism, emoji as icons, colours outside tokens, idle animation loops, animating layout properties.
