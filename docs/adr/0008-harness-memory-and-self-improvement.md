# ADR-0008: Shared, committed memory and a gated self-improvement loop

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16.6
- **Supersedes / superseded by:** none

_Revised twice on 2026-12-07 before first merge._

## Context

Coding agents repeat mistakes across sessions because nothing carries over, and a correction given on one machine does not reach anyone else. Claude Code's built-in auto memory solves the first problem but stores its notes per machine. Its location is configurable through the `autoMemoryDirectory` setting.

Two risks come with any memory that agents write and later read. It only grows, and every line is loaded by every session. And a system that proposes changes to its own instructions tends to improve on what it can see while getting worse elsewhere; reported gains from self-improving agent setups come from strict selection of a few changes, not from the proposing.

## Decision

1. **One shared memory.** Auto memory is redirected into `.claude/memory/` in this repository and committed. `make setup` writes the absolute path into the git-ignored `.claude/settings.local.json`; a SessionStart hook reports when the redirect is missing. Memories ship in the pull request that produced them and are reviewed like code.
2. **Prose is the last resort.** A lesson becomes, in order of preference: a fix, a test, a mechanical check, a path-scoped rule, an ADR, and only then a memory. Adding nothing is the normal outcome.
3. **Hard budgets, held by tests.** At most 60 memories; index lines at most 200 characters; the index under 200 lines and 25 KB. Past the limit, adding one means removing one.
4. **`/retro` deletes before it adds**, promotes recurring memories into rules, checks, skills, or ADRs, and merges overlapping memories by keeping one verbatim and deleting the other. It never rewrites a memory for tidiness.
5. **Claims are limited by proof.** A harness change may be justified as a deletion (nothing loads it, or it is no longer true) or as a repair of a reproduced fault. A claim that a harness change makes agents do better work is not accepted on argument alone; it needs a before-and-after run on tasks the proposer did not choose. Until such a replay set exists, no such claim is made.
6. **A person merges** every memory and harness change. The parts that judge agents are protected separately (ADR-0015).

## Options considered

| Option | For | Against |
|---|---|---|
| Auto memory redirected into the repository (chosen) | One mechanism; captures corrections automatically; shared and reviewed | Needs a setup step per checkout; personal notes can leak in, caught in review |
| Machine-local auto memory plus a separate hand-promoted team file | Keeps personal and team apart | Two systems; promotion is a chore that gets skipped |
| A background observer that mines sessions into scored patterns | Fully automatic | A second always-on agent; unreviewed text steering every session |
| A vector store of past sessions | Rich recall | Infrastructure for a small corpus; unreviewable |

## Consequences

- A wrong memory is a wrong instruction for everyone, so review of `.claude/memory/` matters.
- The index is append-mostly and uses a union merge, so CI must check it for duplicates and dangling entries.
- The memory stays small by design; most knowledge ends up as tests, rules, and ADRs.

## How we will check it

- `harness.yml` enforces the budgets and index consistency on every pull request.
- The scorecard tracks memory count, memories deleted, and memories promoted to checks.

## Revisit when

The 60-memory budget is hit repeatedly with nothing safe to delete, or review of memory changes becomes a rubber stamp.

## Sources

- Claude Code docs, "How Claude remembers your project": auto memory, `MEMORY.md` load limits, `autoMemoryDirectory`, path-scoped rules.
- Git documentation, `gitattributes`: the `union` merge driver.
- Public research on self-improving agent harnesses and on drift in repeatedly rewritten LLM memories.
