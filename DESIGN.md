# TriageFlow DESIGN.md

> The design system for TriageFlow, in the section format used by the `awesome-design-md` collection so design-generating agents can read it directly. Token structure and the glass pattern are carried over from `whooper-ui` and extended with a light theme.

## Overview

TriageFlow is a calm control room for a noisy comment section. The interface is dark brushed metal: a near-black canvas with frosted glass panels, steel-grey controls, and a dim cool glow behind the glass. In light mode it flips to dark graphite on platinum. The accent has no hue. The only strong colour on screen is status: green for replied, red for hidden, amber for needs you. Numbers count up, comments flow through a live river and settle into their outcome, and nothing demands attention unless it needs the creator.

Personality: confident, quiet, fast, understated. Motion explains what the system is doing; it never decorates for its own sake.

One-line descriptor: graphite and brushed steel over near-black glass, a dim grey glow, no accent hue, status as the only colour.

The theme is named **Graphite Stealth**.

## Colors

All colours are CSS custom properties on `:root` (light) and `.dark`. Components never use raw hex values. Theme switching uses `next-themes` with the `class` strategy; the default follows the system setting.

### Brand & Accent

The accent is metal, not a hue. In dark mode it is light steel on near-black; in light mode it is graphite on platinum.

| Token | Dark | Light | Use |
|---|---|---|---|
| `--accent` | `#AEB6C2` | `#14171B` | Primary actions, active nav, links |
| `--accent-hover` | `#C9D0DA` | `#2A2F36` | Hover and pressed |
| `--accent-soft` | `rgba(174,182,194,0.11)` | `rgba(20,23,27,0.07)` | Fill behind the active nav item and accent icons |
| `--accent-glow` | `#6F7B8C` | `#6F7B8C` | The glow behind the glass, gradient borders, focus halo |
| `--accent-metal` | `linear-gradient(180deg, #FFFFFF 0%, #AEB6C2 42%, #888E97 100%)` | `linear-gradient(180deg, #555A61 0%, #14171B 50%, #07080A 100%)` | Primary button fill and the headline metric number |
| `--text-on-accent` | `#101014` | `#FFFFFF` | Text on a primary button |

The accent is one token family. Rebranding means changing these values.

### Surface

| Token | Dark | Light |
|---|---|---|
| `--bg` | `#06070A` | `#E9EBEF` |
| `--bg-raised` | `#0D0F13` | `#FFFFFF` |
| `--bg-mid` | `#14171B` | `#F1F2F5` |
| `--bg-high` | `#1D2127` | `#DFE2E8` |
| `--glass` | `rgba(255,255,255,0.045)` | `rgba(255,255,255,0.58)` |
| `--glass-strong` | `rgba(16,16,22,0.62)` | `rgba(255,255,255,0.74)` |
| `--glass-border` | `rgba(255,255,255,0.08)` | `rgba(17,17,17,0.08)` |
| `--hairline` | `rgba(255,255,255,0.06)` | `rgba(17,17,17,0.06)` |

### Text

| Token | Dark | Light |
|---|---|---|
| `--text` | `#EEEEEE` | `#171717` |
| `--text-secondary` | `#B4B4BB` | `#4B4B53` |
| `--text-muted` | `#8C8C93` | `#63636B` |

### Semantic

Outcome colours are the vocabulary of the product. Each outcome always uses the same colour, icon, and label.

| Outcome | Token | Dark | Light | Icon |
|---|---|---|---|---|
| Replied | `--outcome-replied` | `#3DD68C` | `#196E4B` | message-circle-reply |
| Hidden | `--outcome-hidden` | `#FF6369` | `#C02228` | eye-off |
| Needs you | `--outcome-hold` | `#FFB224` | `#9A4D00` | hand |
| No action | `--outcome-none` | `#8C8C93` | `#63636B` | minus-circle |
| In progress | `--outcome-progress` | `#3E9EFF` | `#0B5FBF` | loader |
| Failed | `--outcome-failed` | `#EF5A5F` | `#C02228` | alert-triangle |

Category hues for charts (praise, question, feedback, spam, toxic) come from a separate five-step categorical scale defined in `packages/ui/tokens/chart.ts`, checked for distinguishability in both themes and for colour-vision deficiency. Outcome colour is never the only signal: every pill carries an icon and a text label.

Contrast: body text and interactive text must meet WCAG AA (4.5:1) in both themes. The values above were computed against `--bg` when the theme was chosen: every text, accent, and outcome colour is at least 4.75:1 on its background, and button text is at least 4.97:1 across the whole metal gradient. Text on glass over the glow is not covered by that calculation, so axe in CI remains the check that counts.

Because the accent has no hue, a primary action stands out by brightness and by its metal finish, not by colour. Never rely on a grey control being noticed next to a status colour: give primary actions size and position as well.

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
| 0 | `--bg` with the glow behind | Page |
| 1 | `--glass` + `backdrop-blur-xl` + 1 px `--glass-border` | Standard panels, list containers |
| 2 | Gradient-border glass (below) | Metric cards, hero panels, the needs-you card |
| 3 | `--glass-strong` + `backdrop-blur-2xl` + soft shadow | Drawers, popovers, command palette, the assistant |

**Gradient-border glass (the signature surface).** An outer wrapper with 1 px padding carries a 135° gradient from a bright metal edge through near-transparent to `--accent-glow`; the inner surface is `--glass-strong` with `backdrop-blur-xl`. This is the `GlassPanel` from `whooper-ui`, with its hardcoded colours replaced by tokens so it works in both themes.

Light-mode glass needs help to read as glass: a slightly stronger border, a faint shadow (`0 1px 2px rgba(17,17,17,0.04), 0 8px 24px rgba(17,17,17,0.06)`), and the glow at lower opacity behind it.

### Decorative Depth

- **Glow:** two or three large blurred radial gradients in `--accent-glow` and a pale steel sheen, drifting on an 18 s alternate loop. They read as light on metal, not as colour. Full strength on landing and onboarding; about a third of that behind the dashboard.
- **Grid:** a faint 32 px hairline grid, masked to fade out from the top-right, behind the glass.
- **Edge light:** panels carry a 1 px top inset highlight, like a machined edge.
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

- **Primary:** `--accent-metal` fill, `--text-on-accent` text, `--radius-sm`, a bright 1 px top inset highlight and a soft `--accent-glow` halo; hover lifts 1 px and brightens; press scales to 0.98.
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

`frosted-ui` text fields and selects, with the focus ring in `--accent` (2 px, 2 px offset) with an `--accent-glow` halo and invalid state in `--outcome-hidden`, as configured in `whooper-ui`. Forms validate with Zod and show errors inline beneath the field.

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
- `prefers-reduced-motion`: the river becomes a simple list that updates in place, counters jump to their value, the glow is static. This mirrors the reduced-motion block in `whooper-ui`.

## Do's and Don'ts

### Do

- Use tokens for every colour, radius, and duration.
- Build and review every component in both themes, in Storybook, before it ships.
- Pair every outcome colour with its icon and label.
- Keep the accent hueless. Let outcome colours be the only colour, and let metal, glow, and brightness carry the brand.
- Use motion to show cause and effect: a comment came in, this is what happened to it.
- Offer Undo on every action that changes something public.

### Don't

- Don't stack glass on glass more than two levels deep; blur compounds and text contrast suffers.
- Don't put body text directly on the glow without a glass surface beneath it.
- Don't use drop shadows for elevation in dark mode.
- Don't animate layout properties or run more than one attention-seeking animation at a time.
- Don't introduce a coloured accent, gradient, or tinted glow. A hue anywhere but status breaks the theme.
- Don't make the metal gradient loud: no mirror chrome, no rainbow reflections.
- Don't hide information behind hover alone.
- Don't use raw hex values, `bg-white/…`, or `text-white` in components; those are what broke theme support in the source patterns.
