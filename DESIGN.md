# TriageFlow DESIGN.md

> The design system for TriageFlow, in the section format used by the `awesome-design-md` collection so design-generating agents can read it directly. Token structure and the glass pattern are carried over from `whooper-ui` and extended with a light theme.

## Overview

TriageFlow is a calm control room for a noisy comment section. The interface is a dark, near-black canvas (or a warm paper-white one in light mode) with frosted glass panels floating over a slow aurora glow. One warm accent marks the things the product did for you. Numbers count up, comments flow through a live river and settle into their outcome, and nothing demands attention unless it needs the creator.

Personality: confident, quiet, fast. Motion explains what the system is doing; it never decorates for its own sake.

One-line descriptor: near-black glass over a drifting ember aurora, a single orange accent, count-up metrics and a live comment river.

## Colors

All colours are CSS custom properties on `:root` (light) and `.dark`. Components never use raw hex values. Theme switching uses `next-themes` with the `class` strategy; the default follows the system setting.

### Brand & Accent

| Token | Dark | Light | Use |
|---|---|---|---|
| `--accent` | `#FA4616` | `#E23D10` | Primary actions, active nav, the "handled for you" highlight |
| `--accent-hover` | `#FF5C2E` | `#C9340B` | Hover and pressed |
| `--accent-soft` | `rgba(250,70,22,0.12)` | `rgba(226,61,16,0.10)` | Tinted fills behind accent icons and pills |
| `--accent-glow` | `rgba(250,70,22,0.22)` | `rgba(226,61,16,0.14)` | Gradient borders, aurora, focus halo |

The accent is one token family. Rebranding means changing these four values.

### Surface

| Token | Dark | Light |
|---|---|---|
| `--bg` | `#0A0A0A` | `#FAF9F7` |
| `--bg-raised` | `#111111` | `#FFFFFF` |
| `--bg-mid` | `#191919` | `#F3F1EE` |
| `--bg-high` | `#222222` | `#EAE7E2` |
| `--glass` | `rgba(255,255,255,0.03)` | `rgba(255,255,255,0.62)` |
| `--glass-strong` | `rgba(13,13,18,0.80)` | `rgba(255,255,255,0.82)` |
| `--glass-border` | `rgba(255,255,255,0.08)` | `rgba(17,17,17,0.08)` |
| `--hairline` | `rgba(255,255,255,0.06)` | `rgba(17,17,17,0.06)` |

### Text

| Token | Dark | Light |
|---|---|---|
| `--text` | `#EEEEEE` | `#171717` |
| `--text-secondary` | `#B4B4B4` | `#525252` |
| `--text-muted` | `#7B7B7B` | `#8A8A8A` |
| `--text-on-accent` | `#FFFFFF` | `#FFFFFF` |

### Semantic

Outcome colours are the vocabulary of the product. Each outcome always uses the same colour, icon, and label.

| Outcome | Token | Dark | Light | Icon |
|---|---|---|---|---|
| Replied | `--outcome-replied` | `#30A46C` | `#218358` | message-circle-reply |
| Hidden | `--outcome-hidden` | `#E54D2E` | `#CE2C31` | eye-off |
| Needs you | `--outcome-hold` | `#FFB224` | `#AD5700` | hand |
| No action | `--outcome-none` | `#7B7B7B` | `#8A8A8A` | minus-circle |
| In progress | `--outcome-progress` | `#3E9EFF` | `#0B68CB` | loader |
| Failed | `--outcome-failed` | `#E5484D` | `#CE2C31` | alert-triangle |

Category hues for charts (praise, question, feedback, spam, toxic) come from a separate five-step categorical scale defined in `packages/ui/tokens/chart.ts`, checked for distinguishability in both themes and for colour-vision deficiency. Outcome colour is never the only signal: every pill carries an icon and a text label.

Contrast: body text and interactive text must meet WCAG AA in both themes. This is verified by axe in CI, not assumed from the table.

## Typography

### Font Family

- **Sans:** Inter (variable), loaded with `next/font`, exposed as `--font-sans`. Used everywhere, as in `whooper-ui`.
- **Mono:** JetBrains Mono, for IDs, confidence values, and the decision trace.

### Hierarchy

| Role | Size / line height | Weight | Tracking |
|---|---|---|---|
| Display (landing hero) | 64 / 68 | 600 | -0.03em |
| H1 (page title) | 30 / 36 | 600 | -0.02em |
| H2 (section) | 20 / 28 | 600 | -0.01em |
| Metric number | 36 / 40 | 600 | -0.02em, tabular numerals |
| Body | 15 / 24 | 400 | 0 |
| Small / label | 13 / 18 | 500 | 0 |
| Micro (pill, meta) | 12 / 16 | 500 | 0.01em |

### Principles

- Tabular numerals on every number that changes, so counting animations do not shift layout.
- Sentence case for all UI text. No all-caps labels.
- Comment text is rendered exactly as written, in body size, never truncated mid-word; long comments clamp to three lines with an expander.
- The gradient headline treatment from `whooper-ui` (`.gradient-text`) is reserved for the landing page and empty states.

## Layout

### Spacing System

A 4 px base. Common steps: 4, 8, 12, 16, 20, 24, 32, 48, 64. Panel padding is 20 (`md`) by default, 32 (`lg`) for hero panels, 12 (`sm`) for dense lists, matching the `GlassPanel` padding map.

### Grid & Container

- App shell: fixed 248 px sidebar (collapses to a 64 px rail), fluid content with a 1280 px maximum and 32 px gutters.
- Overview uses a 12-column grid: four metric cards at 3 columns each; the activity river spans 8 with the needs-you preview at 4.
- Inbox is a single dense column with a 420 px detail drawer.

### Whitespace Philosophy

Dense where the creator scans (inbox rows), generous where they decide (the needs-you card). One primary action per view.

### Responsive Strategy

#### Breakpoints

`sm` 640, `md` 768, `lg` 1024, `xl` 1280, `2xl` 1536.

#### Touch Targets

Minimum 44 × 44 px on touch devices. Row actions that appear on hover on desktop are always visible on touch.

#### Collapsing Strategy

Below `lg` the sidebar becomes a bottom tab bar with five destinations (Overview, Inbox, Needs you, Posts, More). Metric cards become a horizontally snapping row. The detail drawer becomes a full-screen sheet.

#### Image Behavior

Post thumbnails are square, `object-cover`, 12 px radius, lazy-loaded with a blurred placeholder.

## Elevation & Depth

Depth comes from translucency and blur, not drop shadows.

| Level | Treatment | Use |
|---|---|---|
| 0 | `--bg` with the aurora behind | Page |
| 1 | `--glass` + `backdrop-blur-xl` + 1 px `--glass-border` | Standard panels, list containers |
| 2 | Gradient-border glass (below) | Metric cards, hero panels, the needs-you card |
| 3 | `--glass-strong` + `backdrop-blur-2xl` + soft shadow | Drawers, popovers, command palette, the assistant |

**Gradient-border glass (the signature surface).** An outer wrapper with 1 px padding carries a 135° gradient from a light edge through near-transparent to `--accent-glow`; the inner surface is `--glass-strong` with `backdrop-blur-xl`. This is the `GlassPanel` from `whooper-ui`, with its hardcoded colours replaced by tokens so it works in both themes.

Light-mode glass needs help to read as glass: a slightly stronger border, a faint shadow (`0 1px 2px rgba(17,17,17,0.04), 0 8px 24px rgba(17,17,17,0.06)`), and the aurora at lower opacity behind it.

### Decorative Depth

- **Aurora:** two or three large blurred radial gradients in accent and a cool counter-hue, drifting on an 18 s alternate loop (the `landing-aurora-drift` pattern). Full strength on landing and onboarding; about a third of that behind the dashboard.
- **Grain:** an optional 2–3% noise overlay to stop banding on large gradients.

## Shapes

### Border Radius Scale

| Token | Value | Use |
|---|---|---|
| `--radius-sm` | 8 px | Inputs, small buttons |
| `--radius-md` | 12 px | Thumbnails, icon tiles, menus |
| `--radius-lg` | 16 px | Panels and cards (`rounded-2xl`) |
| `--radius-xl` | 24 px | Hero panels, sheets |
| `--radius-full` | 9999 px | Pills, avatars, the theme toggle |

### Photography Geometry

Avatars are circles. Post thumbnails are rounded squares. Platform badges (Instagram, Facebook) sit as a 16 px circle on the lower-right corner of an avatar or thumbnail.

## Components

### Buttons

- **Primary:** solid `--accent`, white text, `--radius-sm`, subtle inner highlight; hover lifts 1 px and shifts to `--accent-hover`; press scales to 0.98.
- **Secondary:** glass level 1 with border; hover raises border opacity.
- **Ghost:** text only; hover shows `--glass`.
- **Destructive:** `--outcome-hidden` text on glass; solid on confirm.
- Loading state swaps the label for a spinner without changing width.

### Cards & Containers

- **GlassPanel:** props `gradient` and `padding`; entrance animation is opacity 0 → 1 and y 8 → 0 over 350 ms, ease-out.
- **MetricCard:** icon tile (40 px, `--radius-md`, tinted fill, 1 px ring) top-left; count-up number; muted label; optional sparkline and delta. Hovering scales the icon tile to 1.05. Accent variants map to outcome colours.
- **CommentRow:** avatar, handle, comment text, post chip, outcome pill, time; the reply nests beneath with a connecting hairline.
- **PostCard:** thumbnail with an outcome ring drawn around it (segmented by outcome share) and a comment count badge.

### Inputs & Forms

`frosted-ui` text fields and selects, with the focus ring in `--accent` (2 px, 2 px offset) and invalid state in `--outcome-hidden`, as configured in `whooper-ui`. Forms validate with Zod and show errors inline beneath the field.

### Navigation

- **Sidebar:** glass level 1; the active item has an accent-soft fill and a 2 px accent bar that slides between items with a shared layout animation.
- **Top bar:** account switcher, global search, theme toggle (sun and moon morph), assistant button.
- **Command palette (`⌘K`):** level 3 glass, fuzzy search across pages, comments, posts, and actions.
- **Tabs with counts:** the underline slides between tabs; counts animate when they change.

### Signature Components

- **Activity river:** a horizontal lane diagram. New comments enter from the left as chips, pause in "Reading" with a soft pulse, then travel along a curved path into their outcome lane and settle with a small spring. Chips use shared layout IDs so a chip can expand into its full row on click. At high volume, chips aggregate into counted bundles so the view stays legible.
- **AnimatedCounter:** digits roll to the new value over about 600 ms; tabular numerals.
- **Outcome ring:** a thin segmented ring showing outcome share for a post or a day; segments draw in sequentially.
- **Confidence meter:** a small arc with the calibrated confidence and a tick at the routing threshold, shown in the "Why" drawer.
- **Decision trace:** a vertical stepper (Rules → Classifier → Claude → Policy → Action) where each step reveals its result in order, with the deciding step highlighted.
- **Needs-you card:** one card at a time; approve sends it off to the right with a green trail, dismiss drops it down and fades; the next card rises into place.
- **Autonomy slider:** three stops (Moderate only, Cautious, Autopilot) with a live preview of what each changes.
- **Skeletons:** glass blocks with a slow shimmer, matching the final layout exactly.
- **Toasts:** `sonner`, bottom-right, every destructive action offers Undo.

### Motion

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Entrances, drawers |
| `--ease-in-out` | `cubic-bezier(0.65, 0, 0.35, 1)` | Position changes |
| Spring (settle) | stiffness 420, damping 32 | Chips landing, card swaps |
| `--dur-fast` | 150 ms | Hover, press |
| `--dur-base` | 250–350 ms | Panel and list entrances |
| `--dur-slow` | 600 ms | Counters, ring draws |

- List entrances stagger at 30–40 ms per item, capped at ten items.
- Page transitions cross-fade content with a 4 px rise; the shell never animates.
- Theme switching cross-fades colours over 200 ms using the View Transitions API where available.
- Animate only `transform` and `opacity`. Blur surfaces do not animate their blur radius.
- `prefers-reduced-motion`: the river becomes a simple list that updates in place, counters jump to their value, the aurora is static. This mirrors the reduced-motion block in `whooper-ui`.

## Do's and Don'ts

### Do

- Use tokens for every colour, radius, and duration.
- Build and review every component in both themes, in Storybook, before it ships.
- Pair every outcome colour with its icon and label.
- Keep one accent. Let outcome colours carry meaning and the accent carry brand.
- Use motion to show cause and effect: a comment came in, this is what happened to it.
- Offer Undo on every action that changes something public.

### Don't

- Don't stack glass on glass more than two levels deep; blur compounds and text contrast suffers.
- Don't put body text directly on the aurora without a glass surface beneath it.
- Don't use drop shadows for elevation in dark mode.
- Don't animate layout properties or run more than one attention-seeking animation at a time.
- Don't use the accent colour for errors or the hidden outcome, even though both are warm.
- Don't hide information behind hover alone.
- Don't use raw hex values, `bg-white/…`, or `text-white` in components; those are what broke theme support in the source patterns.
