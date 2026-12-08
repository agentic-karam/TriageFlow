# ADR-0022: Accessibility: WCAG 2.1 AA, enforced on every change

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §13.7, §13.9, §15, §16.8
- **Supersedes / superseded by:** none

## Context

The dashboard is dense, animated, and built on a low-contrast metallic theme with a hueless accent: exactly the kind of interface that excludes people when accessibility is left to the end. The owner requires WCAG 2.1 compliance, enforced for all work, not audited once.

## Decision

Every user-facing change conforms to **WCAG 2.1 level AA**. Conformance is a merge requirement, checked by tools where tools can check and by a recorded manual pass where they cannot.

**What this means in the product**

- **Perceivable:** text contrast at least 4.5:1 (3:1 for large text and for interface components and focus indicators), in both themes and on every surface including glass over the light field. Status is never colour alone: each has an icon and a text label. All images and icons that carry meaning have text alternatives; decorative canvases are hidden from assistive technology. Content reflows at 320 px wide and at 200% zoom without loss.
- **Operable:** every action works by keyboard with a visible focus indicator and a logical order; no keyboard traps; a skip link to main content; single-key shortcuts can be turned off or remapped; touch targets at least 44 × 44 px; nothing flashes more than three times a second; motion triggered by interaction can be disabled, and all non-essential animation stops under `prefers-reduced-motion`. Drag actions have a non-drag alternative.
- **Understandable:** one `h1` per page and a correct heading order; form fields have visible labels, errors are identified in text and tied to their field, and destructive actions can be undone or are confirmed; language is set on the page and on replies shown in other languages.
- **Robust:** semantic HTML first, ARIA only where HTML has no element for it; correct names, roles, and states; live updates (new outcomes, toasts, counters) are announced through polite live regions without stealing focus, and the stream of announcements is rate-limited so a busy feed does not flood a screen reader.

**How it is enforced**

| Layer | Check |
|---|---|
| While writing | Lint rules for accessibility (Biome's a11y group) on all JSX; the `ui-reviewer` agent reviews against this ADR |
| Component | Each `packages/ui` component has an axe test in its unit tests and a Storybook story checked in light and dark |
| Page | Playwright runs axe on every route in both themes, at desktop and 320 px, with reduced motion on and off; zero violations at any severity for WCAG 2.1 A and AA rules |
| Keyboard | An end-to-end test completes each core flow (onboard, review inbox, resolve a hold, undo, edit a keyword rule) using the keyboard only |
| Contrast | Token contrast is computed in a unit test from the design tokens, so a token change that breaks 4.5:1 fails before any page is built |
| Manual | Before each milestone that ships interface: a screen-reader pass (VoiceOver and NVDA) on the core flows, recorded in the pull request |
| Pull request | The Evidence section has an Accessibility line: which checks ran and their result |

Automated tools find only part of what WCAG requires, so the manual pass is part of the requirement, not an extra.

## Options considered

| Option | For | Against |
|---|---|---|
| WCAG 2.1 AA as a merge gate, automated plus recorded manual checks (chosen) | Problems are caught when cheap; no audit cliff | Slower interface work; some effects are constrained |
| Audit before launch | Less friction now | Finds structural problems when they are expensive; the theme and effects make this likely |
| Automated checks only | Cheap | Misses keyboard order, screen-reader sense, and most of "understandable" |
| Target AAA | Stronger | Several AAA criteria conflict with a dense dashboard; AA is the recognised requirement |

## Consequences

- The Graphite Stealth theme keeps its look but every token pair is contrast-tested; effects that cannot meet contrast or reduced-motion rules are cut.
- The activity river, light field, and cell loading each need a non-visual equivalent: a live region summary, hidden decoration, and a text status.
- Third-party effect components (ADR-0019) are wrapped to meet these rules before use.
- Backend-only changes mark the Accessibility line "not owed".

## How we will check it

- `web-quality.yml` and `e2e.yml` are required checks and fail on any axe violation or a failing keyboard-only flow.
- The contrast unit test runs in `ci.yml`.
- The harness scorecard tracks axe violations found (target zero) and the date of the last manual screen-reader pass.

## Revisit when

WCAG 2.2 AA becomes the requirement (its additions, such as focus appearance and target size, are mostly met already), or a legal requirement names a different standard.

## References

- W3C, Web Content Accessibility Guidelines (WCAG) 2.1.
- W3C WAI-ARIA Authoring Practices Guide.
- Deque axe-core rule documentation.
