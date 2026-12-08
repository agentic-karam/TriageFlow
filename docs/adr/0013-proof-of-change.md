# ADR-0013: Every change ships with proof that it works

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16.8, §15
- **Supersedes / superseded by:** none

## Context

An agent stops when work looks done. Passing lint, types, and unit tests shows the code is well-formed; it does not show the change does what was asked on the running system. Claude Code's own guidance is to give the agent a check that returns pass or fail and to ask for evidence (the command and its output, or a screenshot) because "all tests pass" on its own says little. Classic test practice adds a second point: a test that has never been seen to fail proves nothing, which is why test-first and mutation testing both insist on watching the check go red.

## Decision

A change is not done until it carries evidence, at the proof level its risk calls for, and until each new check has been seen to fail without the change.

**Proof levels**

| Level | Question it answers | How | Owed by |
|---|---|---|---|
| P0 Assumption check | Is what I believe about the outside world true? | Call the real thing first: the Meta endpoint via the simulator or a recorded fixture, the actual database row, the real log line | Any change that depends on an external contract, or any bug fix (reproduce it first) |
| P1 Static | Is it well-formed? | Format, lint, types, structure and import-boundary checks | Every change |
| P2 Unit | Does the logic hold? | Unit tests for the touched units | Any change to logic |
| P3 Integration | Do the parts work together? | The Compose stack with the Meta simulator; Temporal test environment; a real Postgres and Redis | Changes to workflows, activities, API routes, database, Redis use |
| P4 End to end | Does the product flow work? | Playwright through the web app against the local stack, with screenshots in both themes | Changes a creator can see or that cross web, API, and worker |
| P5 Outcome review | Is it right for the creator? | An independent reviewer uses the running app against the spec section, without seeing the diff (ADR-0014) | New or changed creator-facing behaviour |

**Rules**

1. **Red before green.** A new or changed test is run against the old code, or with the fix reverted, and seen to fail. A bug fix starts with a failing reproduction. The evidence records both runs.
2. **Evidence, not assertion.** The pull request has an Evidence section: one line per level with the command, the commit it ran on, and the result or a link to the output or screenshot. A level that is not owed says `not owed` and why.
3. **Read expected values from their source.** A test does not restate a value owned by another part of the system (a route, a schema, a hostname, a recorded response); it reads it from there. A mock is built from a recorded real response.
4. **Evidence is refreshed on every push.** Stale evidence is removed, not left.
5. **Only two reasons to skip a level:** the level is not owed by the table above, or the environment for it does not exist yet, in which case the pull request says so in its first line.

## Options considered

| Option | For | Against |
|---|---|---|
| Risk-based proof levels with evidence (chosen) | Catches "looks done"; cost scales with risk; reviewable | More to do on creator-facing changes |
| CI green is enough | Simple | Green CI on a change that does not work is the common failure |
| Full end-to-end on every change | Strong | Slow; conflicts with ADR-0009 |

## Consequences

- `/verify` runs the levels a diff owes and writes the Evidence section.
- The Stop hook enforces P1. CI enforces P1 to P4. P0 and P5 are shown by evidence in the pull request.
- Bug-fix pull requests are a little longer, because the failing reproduction is part of them.

## How we will check it

- `evidence-check.yml` fails a pull request whose Evidence section is missing, has an empty owed level, or cites a commit that is not the head.
- A sample of merged pull requests is replayed at each milestone: revert the change, confirm the cited tests fail.

## Revisit when

Evidence becomes boilerplate nobody reads, or escaped defects keep coming from a level the table does not require for that kind of change.

## Sources

- Claude Code docs, "Best practices": give Claude a check to run; ask for evidence; enforce with a Stop hook.
- Anthropic, "Building verification loops in Claude Code with skills".
- Test-first ("red, green, refactor") and mutation testing practice: a check is trusted only after it has been seen to fail.
