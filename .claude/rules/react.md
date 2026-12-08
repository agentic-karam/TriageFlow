---
paths:
  - "apps/web/**/*.tsx"
  - "packages/ui/**/*.tsx"
---

# React and the interface

- Tokens only; no raw colours. Every component works in light and dark and respects reduced motion (DESIGN.md).
- WCAG 2.1 AA: keyboard-operable with visible focus, labelled controls, polite live regions, semantic HTML first. Add the axe test with the component (ADR-0022).
- TanStack Query owns everything fetched from or saved to the API, with optimistic updates. Zustand owns interface and live-stream state (ADR-0020).
- Server components by default; heavy work goes to a web worker.
