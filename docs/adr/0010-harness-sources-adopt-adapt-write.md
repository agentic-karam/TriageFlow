# ADR-0010: Harness sources — what we adopt, adapt, and write ourselves

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16
- **Supersedes / superseded by:** none

## Context

Three sources feed the development harness: ECC-harness-Max (v2.2.3, MIT, a fork of Affaan Mustafa's ECC), ponytail (v5.3.3, MIT), and Claude Code's own features. A close read showed they overlap and in places contradict each other.

ECC is a general-purpose plugin: 71 agents, 314 skills, 98 commands, rules for over 20 languages, and about 60 hook scripts (one guard alone is 2,750 lines). Most of it is for stacks and workflows TriageFlow does not have.

ECC's rules conflict with ponytail, which is mandatory here (ADR-0009):

| Topic | ECC rule | Ponytail |
|---|---|---|
| Tests | 80% coverage minimum; test-first is mandatory; unit, integration, and E2E all required | One small test for new non-trivial logic; "one good test, not coverage" |
| Abstraction | Repository pattern behind an interface for data access; a standard API response envelope | No abstraction with one implementation |
| File size | Many small files, 200–400 lines typical | Split by job, never by line count |
| Reuse | Search registries and prefer libraries; clone a skeleton project as a foundation | Never add a dependency for a few lines; standard library first |
| Planning | Generate PRD, architecture, system design, tech doc, and task list before coding | Smallest complete change |
| Agents | Use reviewer and planner agents proactively, in parallel, on every change | Lean by default |

Claude Code now provides several things ECC and our first draft built by hand: auto memory (machine-local, a `MEMORY.md` index of which the first 200 lines or 25 KB load each session), path-scoped rules (`paths:` frontmatter in `.claude/rules/`), `@path` imports in `CLAUDE.md`, and hook events including `SubagentStart`, `PostToolUseFailure`, `PreCompact`, and `SessionEnd`.

## Decision

We will not install the ECC plugin, or any plugin. The whole harness is plain files in this repository that Claude Code loads directly: no marketplace, no install command, no network fetch. We take specific ideas from ECC, write small project-local versions, and let the committed ponytail skills and Claude Code's built-in features do the rest.

**Use as is**

| Thing | Source |
|---|---|
| Ponytail skills (`ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`), committed in `.claude/skills/` with their licence; no plugin, no install | ponytail |
| Auto memory, redirected into the repository as shared memory; `.claude/rules/` with `paths:`; `@` imports; project hooks and `permissions.deny` in `.claude/settings.json` | Claude Code |

**Adapt (rewrite small, for this stack only)**

| Idea | From ECC | Our version |
|---|---|---|
| Config protection | `config-protection.js` blocks edits to existing lint and formatter configs | Same idea; list covers ESLint, Biome, tsconfig, ruff, mypy, CI workflows |
| Block `--no-verify` | `block-no-verify.js` | Same |
| Batch checks at Stop | `post-edit-accumulator.js` + `stop-format-typecheck.js`: record edited files, then format and typecheck once per turn | Same design. Cheaper than typechecking after every edit; the Stop hook exits 2 to keep Claude working when checks fail |
| Cost tracking | `cost-tracker.js` sums usage from the transcript, because the Stop payload carries no usage | Same; writes a local metrics file read by `/cost-report` |
| Session journal | `session-end.js` summarises the transcript | Writes `.claude/memory/journal/` instead of a user-level directory |
| Credential guard | — | Refuses reads of credential files and secrets in written content |
| Pre-compact save | `pre-compact.js` | Writes current task state to the journal before compaction |
| Prompt-defense baseline | Repeated in every ECC agent | Once, in `CLAUDE.md` |
| Harness audit | `harness-audit.js`, seven core categories | Our own short script; adds ADR coverage, repeat-mistake rate, lessons promoted |
| Model routing | `/model-route` heuristic | One paragraph in `CLAUDE.md`; no command |
| Reviewer agents | `mle-reviewer`, `security-reviewer`, `database-reviewer`, `build-error-resolver`; the confidence filter in `code-reviewer` (report only findings you are over 80% sure of) | Project-specific reviewers below |
| Anti-template UI rule | `rules/web/design-quality.md` | Folded into the `ui-reviewer` agent alongside `DESIGN.md` |

**Write ourselves**

`temporal-reviewer`, `outcome-reviewer`, `/verify`, `/adr`, `/retro`, `/recall`, `/trace`, `/sim`, `/eval`, `/prompt-eval`, the ADR check, the signals hook, the determinism lint for workflows, and the Meta simulator. Nothing in ECC or ponytail covers Temporal, ADRs, or this pipeline.

**Leave out**

| Thing | Why |
|---|---|
| ECC rules on coverage, test-first, repository pattern, file size, skeleton projects, planning documents | Conflict with ADR-0009 |
| ECC continuous-learning v2 (instincts, background observer) | Per-user and outside the repository; duplicates auto memory; see ADR-0008 |
| Any plugin or marketplace dependency for the harness | An install step is a way for a session to run unguarded; see ADR-0009 |
| GateGuard fact-forcing gate | Large; ponytail's "read the task and everything it touches first" covers the intent |
| Hookify runtime | A second rule engine; lessons promote to real hooks and lint rules instead |
| tmux, dev-server, desktop-notify, plan-canvas, and multi-harness hooks | Not relevant to this project |
| A generic `code-reviewer` agent with author context | Review runs in fresh-context, read-only subagents (ADR-0014); `ponytail-review` covers correct, safe, scale, tested, fast, lean |
| `tdd-guide`, `planner`, `e2e-runner` agents | Conflict with ADR-0009, or replaced by a command (`/plan`, `make e2e`) |

**Resulting agent roster (seven):** `architect` (Opus), `temporal-reviewer`, `ml-reviewer`, `security-reviewer`, `ui-reviewer`, `outcome-reviewer` (Sonnet), `build-error-resolver` (Haiku).

## Options considered

| Option | For | Against |
|---|---|---|
| Take ideas, write small local versions (chosen) | Only what this stack needs; no rule conflicts; every hook is short enough to read | We maintain about ten small scripts |
| Install the ECC plugin with a reduced profile | Fast start; maintained upstream | Its smallest hook profile still loads rules that contradict ponytail; hundreds of irrelevant skills in context; behaviour changes with upstream |
| Install ECC and ponytail together in full | Maximum features | Two sets of instructions that disagree on tests, abstraction, and dependencies |
| Ponytail and built-in features only | Simplest | No config protection, cost tracking, journal, or project reviewers |

## Consequences

- The harness is small enough to audit: one settings file, about ten hook scripts, six agents, about a dozen commands.
- We do not get ECC upstream improvements automatically. `/retro` checks the ECC changelog at each milestone for ideas worth porting.
- Testing policy is risk-based with named mandatory areas, not a coverage number. This is a deliberate departure from ECC's rules.

## How we will check it

- `harness-audit` counts hooks, agents, and commands and reports total always-loaded context (CLAUDE.md under 200 lines, at most 60 memories).
- Each hook script has a test that feeds it a recorded hook payload.
- No file under `.claude/` asserts a coverage threshold or mandates test-first; a grep in CI enforces it.

## Revisit when

We find ourselves rebuilding a large ECC subsystem piece by piece, or ponytail is removed (which would reopen the ECC rules question).
