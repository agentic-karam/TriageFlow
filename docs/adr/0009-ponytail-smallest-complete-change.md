# ADR-0009: Ponytail (smallest complete change) is mandatory in every service

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16.3, §16.7, §15
- **Supersedes / superseded by:** none

## Context

Coding agents over-build: extra options, wrappers, abstractions with one implementation, and dependencies added for a few lines. Clean architecture is a requirement for this project, and unrequested code is the main way a clean codebase stops being one. The `ponytail` skill (github.com/dietrichgebert/ponytail, MIT, plugin version 5.3.3 at the time of writing) encodes a "smallest change that fully solves the task" discipline, with companion skills for review, audit, and a debt ledger.

## Decision

_Revised on 2026-12-07 before first merge: the skill is carried in the repository, with no install step._

We will apply ponytail at level `full` to all agent work in every app and package, TypeScript and Python alike. The skill files are committed under `.claude/skills/` (`ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`), copied unmodified from the upstream repository at a recorded commit, with the upstream MIT `LICENSE` beside them and the source commit noted in `.claude/skills/ponytail/SOURCE`. Nothing is installed or fetched: cloning the repository is enough.

The main session gets the rules through `CLAUDE.md`. Each subagent lists `ponytail` in its `skills` frontmatter. `/code-review` runs `ponytail-review`; `/ponytail-audit` runs at the end of each milestone; deliberate shortcuts are marked `shortcut: <the limit>, <when to upgrade>` and tracked with `/ponytail-debt`.

Ponytail governs how much code is written. It does not override this project's structure. Where they meet:

- The layering in the spec and the rules in `CLAUDE.md` are "the structure the codebase already has", which ponytail itself says to keep.
- A port (interface) exists only at a real I/O boundary: Postgres, Redis, Temporal, the Meta API, the Claude API. Each has at least two implementations (real and the test or simulator fake), so it is not speculative. No interface is added anywhere else until a second implementation exists.
- Ponytail's "never cut" list (validation at trust boundaries, error handling that prevents data loss, security, accessibility) and this project's non-negotiables (ADR-0005, the eleven rules in `CLAUDE.md`) take precedence over brevity.

## Options considered

| Option | For | Against |
|---|---|---|
| Skill files committed in the repository (chosen) | No install step; works in any clone, CI, or cloud session; the exact text is reviewed and versioned | Upstream updates are a manual, reviewed copy; no plugin hooks |
| Plugin enabled through project settings | Upstream hooks keep the mode active and add a codebase map | Each contributor must run an install command; a session without it runs unguarded; behaviour changes with upstream |
| Our own "keep it small" rule | No third-party text | Reinvents a tested skill |
| Leave it to each developer | No setup | Not enforced |

## Consequences

- Every agent reply ends with what was skipped or not checked, which feeds the session journal.
- We do not get the upstream plugin's session hooks, codebase map, or task board. Nothing leaves the machine.
- Updating the skill is a pull request that replaces the files and the recorded commit, reviewed like any dependency bump.
- Tests follow ponytail's rule (one small test for new non-trivial logic) plus this project's mandatory areas: every policy row, workflows, contracts, and security paths. There is no coverage percentage target and test-first is not required.
- Reviewers can cite a ponytail category (delete, reuse, stdlib, yagni, merge, split) instead of arguing taste.

## How we will check it

- `harness.yml` fails if the skill files or their `LICENSE` and `SOURCE` are missing, or if any agent file omits `ponytail` from its `skills`.
- `ci.yml` checks that every `shortcut:` comment has both a limit and an upgrade trigger, and publishes the debt ledger as a pull request comment when it changes.
- Mechanical proxies in CI: unused code and exports (`knip`, `vulture`), unused dependencies, and a required justification line in the pull request body when a dependency is added.
- `/ponytail-audit` findings at each milestone are filed as tasks; the count is recorded in the harness scorecard.

## Revisit when

Ponytail review findings are routinely overruled, the skill conflicts with an accepted ADR in a way the precedence rules above do not settle, or upstream changes its licence or its data-sharing defaults.
