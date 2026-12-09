# TriageFlow brand theme: Graphite Stealth

> Status: proposal, 2026-12-07. This file holds the brand theme while it is being settled. Where it differs from [`DESIGN.md`](../../DESIGN.md), this file is the newer thinking and `DESIGN.md` gets reconciled when the theme is approved (the differences are listed at the end).

The theme in one line: a two-tone graphite shell, compact instrument-like controls, brushed-steel actions, and a quiet field of light behind the glass that reacts to the cursor. No accent hue. Status is the only colour.

## Where this came from

The owner pointed at the Arcads web app as a reference for feel: a sidebar and main area in different tones, tight radii and padding, a dotted grid behind the hero, grid-style loading placeholders, and glow and cursor effects. I opened it in a 1600 × 900 window and read its layout, spacing, radii, type, and animation definitions from the page.

What I took are principles and proportions, adapted to our graphite palette. No code, assets, colours, fonts, or copy are reused, and our effects are specified from scratch below.

**Observed directly**

| Aspect | What the reference does |
|---|---|
| Shell | A near-black sidebar beside a slightly lighter main area that carries a soft top-to-bottom gradient; one hairline divides them |
| Density | 300 px sidebar; nav rows 32 px tall with 8 px padding and 12 px text; small radii (about 5 px on rows, 8 px on buttons and tiles, 11 px on the main input, full pill only on a few floating actions) |
| Borders | Three strengths of hairline at under 1 px: surface, strong, and control |
| Type | One sans for interface text; a large, medium-weight headline with tight tracking and a vertical white-to-translucent fade; a contrasting display face for section titles |
| Primary action | A white button with dark text on the dark surface; brightness, not colour, marks the action |
| Background | A full-width canvas of small square cells (about 8 px with a 3 px gap) at very low opacity, in bands of slightly different brightness |
| Loading | Each media tile shows its own cell-grid canvas, which cross-fades to the real content over 500 ms |
| Entrances | Content fades in while rising 10 px over about 500 ms, staggered by 100 ms |
| Hover | Tiles lift 4 px and deepen their shadow over 300 ms |
| Glow | A blurred accent shape behind the input "breathes" on a 7 s loop; a small light travels around the input's border on a 4 s loop |

**Not observed.** The browser pane was running as a background page during the session, so the page's animation frames were paused. I could read that the grid, the breathing glow, and the travelling light exist and how they are timed, but I did not see the grid move or respond to the mouse. The cursor and grid-motion behaviour below is our own design, not a description of theirs.

## 1. The two-tone shell

The sidebar is the darkest surface. The main area is one step lighter and carries the light field. Cards sit one step above that. In light mode the relationship holds: the sidebar is the deeper steel, the main area the lighter platinum.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--shell-sidebar` | `#050608` | `#DDE0E6` | Sidebar, command palette backdrop |
| `--shell-main-top` | `#14171C` | `#F6F7F9` | Top of the main area gradient |
| `--shell-main-bottom` | `#0C0E12` | `#ECEEF2` | Bottom of the main area gradient |
| `--surface-card` | `#171A1F` | `#FFFFFF` | Cards, inputs, tiles |
| `--surface-raised` | `#1D2127` | `#FFFFFF` | Popovers, menus, the active nav row |
| `--line` | `#1E2228` | `#D5D8DE` | Default hairline |
| `--line-strong` | `#2A2F36` | `#C3C7CF` | Inputs, cards that need definition |
| `--line-control` | `#6B7380` | `#7F8590` | The outline of inputs and other controls (at least 3:1 on every surface it sits on) |

`--shell-main` is `linear-gradient(180deg, var(--shell-main-top), var(--shell-main-bottom))`.

One 1 px `--line` separates the sidebar from the main area. Nothing else does: no shadow, no gap.

Text, accent, metal, glow, and status tokens are unchanged from `DESIGN.md`. Measured contrast on the new surfaces: primary text 16:1 on the dark main area and 13.5:1 on the light sidebar; muted text 5.2:1 or better on every dark surface. Two adjustments for the light sidebar: muted text there uses `#5C5C64` (5.0:1), and status-coloured text is never placed directly on it (the green measures 4.3:1); statuses in the sidebar appear as pills on `--surface-card`.

## 2. Shape and density

Compact and precise, like an instrument panel. Radii are smaller than in the first draft of `DESIGN.md`.

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 4 px | Tags, keyboard hints, cells of the grid |
| `--radius-sm` | 6 px | Nav rows, small buttons, segmented tabs |
| `--radius-md` | 8 px | Buttons, tiles, thumbnails, menus |
| `--radius-lg` | 12 px | Inputs, cards, panels |
| `--radius-xl` | 16 px | Hero panels, sheets, the assistant |
| `--radius-full` | 9999 px | Outcome pills, avatars, floating "view all" actions only |

| Element | Size |
|---|---|
| Sidebar | 280 px; collapses to a 60 px rail; 12 px inner padding |
| Nav row | 32 px tall; 8 px horizontal padding; 8 px between icon and label; 13 px text; 2 px between rows |
| Section label in sidebar | 11 px, muted, 16 px above and 6 px below |
| Button, small | 28 px tall; 0 10 px padding; 12 px text |
| Button, default | 34 px tall; 0 12 px padding; 13 px text |
| Button, large | 40 px tall; 0 20 px padding; 15 px text |
| Input | 40 px tall single-line; 12 px padding; multi-line starts at 112 px |
| Card padding | 16 px default; 20 px for metric cards; 12 px in dense lists |
| Main content | 1240 px maximum; 32 px side gutters; 40 px above the first heading |
| Grid gaps | 16 px between cards; 12 px in dense grids |

Borders are 1 px (0.75 px where the device supports it). Elevation comes from surface tone and hairlines; shadows are small (`0 2px 4px rgba(0,0,0,0.06)`) and grow only on hover.

## 3. Type

| Role | Face | Size / line | Weight | Tracking |
|---|---|---|---|---|
| Hero headline | Inter | 52 / 56 | 500 | -0.025em |
| Page title | Inter | 28 / 34 | 600 | -0.02em |
| Section title | Inter | 18 / 26 | 600 | -0.01em |
| Metric number | Inter, tabular | 34 / 38 | 600 | -0.02em |
| Body | Inter | 15 / 23 | 400 | 0.01em |
| Interface text | Inter | 13 / 18 | 400 to 500 | 0 |
| Micro | Inter | 12 / 16 | 500 | 0.01em |
| Data, ids, confidence, timings | JetBrains Mono | 12 / 16 | 500 | 0 |

The hero headline and the headline metric number take the metal fade: text filled with a vertical gradient from full brightness at 40% to about 55% opacity at the bottom (the `--accent-metal` idea applied to type). Use it on at most one element per view.

Mono is the theme's second voice. It marks anything machine-produced: confidence values, tier names, timings, counts in tabs. That contrast between calm sans and exact mono does the job a display face would, and stays in character.

## 4. Controls

- **Primary action:** `--accent-metal` fill with `--text-on-accent`, `--radius-md`. Brightness and finish mark it, never colour. One per view.
- **Secondary:** `--surface-card` with a `--line-strong` border.
- **Ghost:** text only; hover fills with `--accent-soft`.
- **Nav row:** muted text at rest; hover brightens the text and fills with `--accent-soft`; the active row uses `--surface-raised` with primary-colour text. No coloured bar.
- **Segmented tabs:** a `--surface-card` track with 4 px padding; the active segment is `--surface-raised` and slides between positions.
- **Floating actions** ("View all") are the only pill-shaped buttons: translucent `--shell-main-bottom` at 60% with a hairline, so the light field shows through.
- **Counts and badges** in the sidebar are mono, 11 px, on `--accent-soft`.

## 5. Signature effects

Five effects carry the brand. Each has a job; none is decoration only.

### 5.1 The light field (background grid)

A canvas behind the main area, never behind the sidebar.

- Square cells, 8 px with a 3 px gap, 1 px corner radius, in `--accent-glow`.
- Resting opacity between 2% and 6% per cell, so the grid is felt more than seen.
- **Drift:** two or three broad bands of slightly higher opacity (up to 12%) move slowly across the field, like light passing over brushed metal. One full pass takes 20 to 30 seconds. Bands are diagonal and soft-edged.
- **Mask:** the field fades to nothing toward the bottom and the far edges, and is strongest behind the page heading.
- **Activity pulse:** when a comment is handled, a single ripple of brighter cells expands from the top of the activity river and fades within 900 ms. This ties the background to what the product is doing. Rate-limited to one ripple per second.

### 5.2 Cursor light

- Cells within about 120 px of the pointer brighten, falling off with distance, to at most 22% opacity.
- The light trails: each cell eases back to rest over about 600 ms, so moving the mouse leaves a short fading wake.
- It never changes layout, never follows on touch devices, and is off inside text inputs and dense tables.
- On cards, a faint radial highlight under the pointer brightens the nearest edge of the card's hairline (an "edge light"), 200 ms ease.

### 5.3 Cell loading

Loading is shown with cells, not grey bars.

- A loading card, thumbnail, or chart shows a small grid of cells at varying low opacity with a slow random twinkle (each cell changes at most once every 400 to 1200 ms).
- A few cells per placeholder are brighter "live" cells that hop position, suggesting work in progress.
- When content arrives, cells resolve in a sweep from top-left to bottom-right over 350 ms while the content cross-fades in over 500 ms.
- Metric numbers use the same idea: digits scramble through mono characters for 300 ms, then settle and count up.
- The placeholder has the exact size of the final content, so nothing shifts.

### 5.4 Edge orbit

A small soft light travels once around the border of the element that currently wants attention: the focused input, or the primary action on the Needs-you card. One lap takes 4 seconds with uneven pacing, so it reads as organic. One orbit on screen at a time. In our palette it is a pale steel highlight, not a colour.

### 5.5 Breathing glow

Behind the main input on a page and behind the hero heading, a wide blurred shape in `--accent-glow` at about 20% opacity scales and fades gently on a 7 second loop. It gives the glass something to refract.

### 5.6 How the effects are built

Interface animation uses Motion for React. The signature effects start from React Bits components, copied into `packages/ui` as source and wrapped (ADR-0019). The owner singled out React Bits' Micro Slats background as close to the grid wanted.

| Effect | Starting point | Notes |
|---|---|---|
| 5.1 Light field | **Micro Slats** (a wall of small slats that rolls like a sea with glinting crests). Alternatives to compare: Shape Grid (a drifting grid of shapes that lights up under the cursor) and Dot Grid (a springy dot grid with click shockwaves) | Recoloured to `--accent-glow` and steel; amplitude turned well down so it reads as light on metal, not waves. Pick one after trying all three on the Overview page |
| 5.2 Cursor light | Built into Shape Grid or Dot Grid if one of those is chosen; otherwise a small layer of our own on the Micro Slats canvas. **Spotlight Card** for the edge light on cards | Off on touch devices and inside inputs |
| 5.3 Cell loading | **Lattice Loader** (a status row with a wave of lit cells) for in-progress rows; **Decrypted Text** for values resolving; **Counter** for the roll-up of metric numbers | Loading placeholders for cards and thumbnails stay our own small canvas, drawn on the shared loop |
| 5.4 Edge orbit | **Star Border** (a light that travels the outline of a button, pill, or card) | Restyled as a pale steel highlight; one on screen at a time |
| 5.5 Breathing glow | Plain CSS keyframes | No library needed |
| Entrances, tile hover, sidebar, tabs | Motion directly | `--ease-out`, the durations in §6 |
| Activity river | Motion layout animations, with **Animated List** as the starting point for rows springing into view | Shared layout ids so a chip can expand into its row |
| Overlays | **Glass Surface** for the command palette and assistant, if glass stays for overlays | Check it against the contrast rule |

Not yet known: which of these components bring `gsap`, `three`, or `ogl` with them. The React Bits index lists those as dependencies some components use but does not say which. That is checked when each component is added, and a component that needs a heavy library loses to an equivalent that does not.

Not adopted: effects that add colour or spectacle the theme rules out (sparks, electric borders, colourful shader backgrounds).

## 6. Motion

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entrances, arrivals |
| `--ease-standard` | `ease-out` | Fades, colour changes |
| `--dur-fast` | 150 ms | Hover, press, colour |
| `--dur-base` | 300 ms | Lifts, sidebar collapse, tab slides |
| `--dur-enter` | 500 ms | Content entering |
| `--dur-slow` | 700 ms | Hero mark, first paint |

- **Enter:** fade in while rising 10 px over `--dur-enter`; siblings stagger by 60 ms (100 ms for hero elements), at most eight in a sequence.
- **Arrive** (logos, the first metric): from 85% scale and 10 px above, overshooting by 1% before settling, over `--dur-slow`.
- **Tile hover:** rise 4 px, shadow deepens, over `--dur-base`.
- **Sidebar collapse:** width over `--dur-base`; labels fade before the width finishes.
- Only `transform` and `opacity` animate. Canvas effects run on one shared animation loop.
- Implemented with Motion for React; the tokens above are exported as Motion transition presets from `packages/ui` so no component hard-codes a duration or curve.

## 7. Rules for the effects

- **Reduced motion:** with `prefers-reduced-motion`, the light field is static, the cursor light and orbit are off, loading shows still cells, and entrances become plain fades.
- **Performance:** the light field and loading cells are drawn in a render worker through `OffscreenCanvas` (ADR-0020), with a static image where that is unavailable. One canvas per view for the light field, capped at the device pixel ratio of 2; it pauses when the tab is hidden or the canvas is off screen, and drops to a static frame if a frame takes longer than the budget three times in a row. Loading cells are drawn on the same shared loop.
- **Contrast:** no effect may reduce text contrast below 4.5:1. Text always sits on a surface token, never directly on bright cells.
- **Restraint:** at most one orbit and one ripple at a time. The effects are quiet on working screens (Inbox, Needs you) and fuller on Overview, onboarding, and the landing page.
- **No hue.** Every effect uses `--accent-glow` and the steel tones. Colour belongs to status.

## 8. Differences from DESIGN.md to reconcile

| Topic | `DESIGN.md` today | This proposal |
|---|---|---|
| Page surfaces | One `--bg` for the whole page | Two-tone shell: darker sidebar, lighter gradient main area |
| Radii | 8 / 12 / 16 / 24 | 4 / 6 / 8 / 12 / 16 |
| Sidebar | 248 px, glass, active item has an accent bar | 280 px, solid darkest surface, active row is a raised fill |
| Panels | Frosted glass everywhere | Solid surfaces by default; glass reserved for overlays and hero panels over the light field |
| Background | Blurred drifting glows and a faint line grid | The cell light field with drift, cursor light, and activity ripple |
| Loading | Shimmering glass skeletons | Cell loading |
| Density | Body-size controls | Compact 28 to 34 px controls and 13 px interface text |

Open questions for the owner: whether glass panels stay as the default card treatment or move to overlays only; and whether the landing page gets a display typeface or keeps Inter with the metal fade.
