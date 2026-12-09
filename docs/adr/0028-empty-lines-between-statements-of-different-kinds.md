# ADR-0028: Empty lines between statements of different kinds

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15.1
- **Supersedes / superseded by:** none

## Context

Function bodies in this repository were written as solid blocks: a `let`, a `const`, a loop and three `if`s with no space between them. The owner finds that hard to read in review. Biome, our formatter and linter, keeps the empty lines an author writes but has no rule that requires them (checked in the configuration schema shipped with Biome 2.6.10).

## Decision

1. **Neighbouring statements of different kinds are separated by one empty line. Neighbouring statements of the same kind may sit together.** So several `const`s, several `let`s, several `if`s, or several calls can form a group; a `let` followed by a `const`, a `const` followed by a `for`, or a call followed by a `return` get an empty line between them.
2. **Kinds:** `const`, `let`, `var`, `if`, `for` (all `for` forms), `while` (and `do`), `return`, `throw`, `try`, `switch`, `break`, `continue`, expression (calls and assignments), `import`, `export` (re-exports), type (aliases and interfaces). An exported declaration has the kind of what it declares.
3. **Functions, classes, enums and namespaces are always set apart,** including from one another.
4. **A comment above a statement belongs to it:** the empty line goes above the comment.
5. **Applies** to every statement list: files, blocks, function and method bodies, `switch` cases. In TypeScript, TSX and JavaScript, for product code, tests and tools.
6. **Enforced and fixed by `tools/statement-spacing`.** `pnpm lint` fails on a missing empty line; `pnpm format` adds it. The commit hook checks staged files.
7. Python follows `ruff format`, which has no equivalent rule; the same convention is expected there by review.

## Options considered

| Option | For | Against |
|---|---|---|
| Our own check and fixer on the oxc parser (chosen) | One small dependency; exact control of the grouping; works with TypeScript 7 | About 100 lines to own |
| ESLint with `@stylistic/padding-line-between-statements` | An existing, well-known rule with a fixer | Its TypeScript parser does not load with TypeScript 7; holding TypeScript back is ruled out by ADR-0023; and it adds three dependencies for one rule |
| A Biome plugin | No second tool | Biome's plugins match syntax patterns and cannot express or fix the whitespace between two statements |
| A convention in `CLAUDE.md` only | Nothing to build | Not checked, so it drifts; and it would not fix the existing code |
| An empty line between every statement | Simplest rule | Splits natural groups such as a run of guards or declarations, which the owner wants kept together |

## Consequences

- Files get longer; diffs for this first application touch most source files once.
- Two tools format code. They do not conflict: Biome preserves a single empty line and the fixer only ever adds one.
- A group is defined by statement kind, not by meaning. Two unrelated calls may sit together; an author can still add an empty line, and it is kept.

## How we will check it

- Unit tests for the tool: each kind boundary, groups kept together, comments, nested blocks, `switch` cases, line endings, idempotence.
- `pnpm lint` in `ci.yml` and the commit hook.

## Revisit when

Biome gains an equivalent rule with a fixer, or the grouping by kind proves too coarse in review.
