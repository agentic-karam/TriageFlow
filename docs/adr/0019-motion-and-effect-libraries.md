# ADR-0019: Motion and effect libraries for the web app

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §13.1, `docs/design/brand-theme.md` §5 to §7
- **Supersedes / superseded by:** none

## Context

The brand theme calls for a moving cell-grid background, cursor-reactive light, cell-style loading, travelling border light, and staged entrances. Building every one of these from scratch is slow and easy to get wrong on performance and accessibility. The owner asked to use an established motion library and pointed to React Bits (reactbits.dev), whose Micro Slats background is close to the background wanted. ADR-0009 says not to add a dependency for a few lines, and to reuse before writing.

## Decision

1. **Motion is the one animation library.** Interface animation (entrances, layout transitions, hover and press, shared-element moves in the activity river, sheets and drawers) uses Motion for React (the `motion` package, the successor to `framer-motion`, which the reference UI already used). No second general-purpose animation library is added for interface work.
2. **React Bits is the source for signature effects, as copied source.** Components are added with its shadcn registry command into `packages/ui/src/features/effects/<component>/`, in the TypeScript + Tailwind variant. The code then lives in this repository: it is reviewed, adapted to our tokens, and versioned like our own. Nothing is fetched at build or run time.
3. **Each adopted component is wrapped, never used raw.** The wrapper binds it to the theme tokens (no hard-coded colours), turns it off or static under `prefers-reduced-motion`, pauses it when off screen or the tab is hidden, and sets its performance budget.
4. **A component's own dependencies are admitted one at a time.** Some React Bits components need `gsap`, `three`, or `ogl`. Each such dependency needs a line of justification in the pull request and is loaded only on the routes that use it. Where two candidates do the same job, the one with no extra dependency wins.
5. **An allowlist, not a free-for-all.** Only the components named in `docs/design/brand-theme.md` §5.6 may be added. Adding another is a pull request that updates that table.

## Options considered

| Option | For | Against |
|---|---|---|
| Motion + selected React Bits components as copied source (chosen) | Fast; proven effects; code is ours to adapt and audit; no runtime dependency on the registry | Copied code must be maintained; some components pull in heavy libraries |
| Write every effect ourselves on canvas | Smallest footprint; exact fit | Slow; reinvents solved problems, against ADR-0009's reuse rule |
| GSAP for everything | Very capable timeline control | A second paradigm beside React state; more than interface animation needs |
| CSS only | No dependency | Cannot do the canvas field, cursor light, or shared-element moves well |

## Consequences

- `packages/ui` gains an `effects` feature holding third-party-derived code, each folder with a `SOURCE` note (component name, variant, date added, upstream licence).
- React Bits is published under "MIT + Commons Clause" and describes itself as free for personal and commercial use. The licence file and any third-party notices shipped with a component are read and kept before that component is added.
- Bundle size is watched per route; the landing page and Overview carry the effects, working screens stay light.

## How we will check it

- `web-quality.yml`: bundle-size diff per route, and Lighthouse budgets on Overview and the landing page with effects on.
- Each wrapper has a test asserting it renders a static frame under reduced motion and stops its loop when hidden.
- A lint rule forbids importing `gsap`, `three`, or `ogl` outside `packages/ui/src/features/effects`.
- `harness.yml` checks every folder under `effects` has a `SOURCE` note.

## Revisit when

An adopted component cannot meet the performance budget after adaptation, or the copied code needs more maintenance than writing the effect would have.

## References

- Motion for React documentation (motion.dev).
- React Bits: reactbits.dev, its component index (`llms.txt`), and the project README (installation and licence).
