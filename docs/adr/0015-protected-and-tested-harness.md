# ADR-0015: The harness is protected from the agents it governs, and is itself tested

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16.10, §15
- **Supersedes / superseded by:** none

## Context

The hooks, permission settings, evaluation sets, and gates are what judge an agent's work. If the agent being judged can edit them, a failing check can be "fixed" by weakening the check, and an evaluation can be passed by editing the evaluation. Published work on self-modifying agent systems reports exactly this failure. A harness is also code: an untested hook can silently do nothing, or block all work.

## Decision

**The judging layer is changed by a person, not by an agent.**

Protected paths:

- `.claude/settings.json`, `.claude/hooks/**`
- Evaluation gates and held-out data: `ml/eval/gates/**`, `ml/eval/heldout/**`, `ml/eval/injection/**`
- Structure and boundary configuration: `tools/structure-lint/**`, dependency-cruiser and import-linter configs
- `.github/CODEOWNERS`, and the required-check workflows (`ci.yml`, `eval-gate.yml`, `adr-check.yml`, `evidence-check.yml`, `harness.yml`)

Enforced in three layers, because each one alone has gaps:

1. **Permission rules.** `permissions.deny` in `.claude/settings.json` lists `Edit(...)` rules for the protected paths. Deny rules are evaluated before allow rules and cannot be overridden by them, and they also cover shell redirects to those files.
2. **A PreToolUse hook** blocks Bash commands that would write to protected paths by other means (`sed -i`, `mv`, `git checkout --`), since permission rules on Bash match command text and are not a complete boundary.
3. **Repository rules.** CODEOWNERS plus branch protection require the owner's review for any pull request touching a protected path. This is the backstop that does not depend on the agent's environment.

Everything else in `.claude/` (agents, skills, commands, rules, memory) may be improved by the agent using it, in the same pull request as the work that exposed the problem.

**The harness is tested like product code.**

- Every hook has a test that feeds it recorded hook payloads and asserts allow, block, or message.
- Hooks are small, do one thing, and fail open on their own internal errors: a bug in a hook must not stop work, and the CI checks behind it still apply. Each failure-open is logged as a signal.
- A blocking hook has a per-command override that is visible in the transcript and logged, so a person can proceed deliberately. Overrides are counted in the scorecard.
- `harness.yml` runs on every pull request: hook tests, a lint over `.claude/` (every agent declares tools and model; every rule has a `paths:` field; every skill and command referenced exists; memory index consistent and within budget), and a check that the deny list still covers the protected paths.

## Options considered

| Option | For | Against |
|---|---|---|
| Deny rules + hook + CODEOWNERS, with harness tests (chosen) | Defence in depth; the last layer is outside the agent's reach | Bootstrapping needs a person to commit harness changes |
| ADR reference required, agent may still edit | Low friction | The judged can rewrite the judge |
| Read-only harness in a separate repository | Strong isolation | Slow to improve; splits context |
| Fail-closed hooks | Safer on paper | One hook bug blocks all work; CI already backstops |

## Consequences

- During milestone 0 the harness is built by agents; protection is switched on as the last step of the harness task, and from then on changes to the protected paths are made or applied by the owner.
- An agent that believes a gate is wrong says so and proposes the change in the pull request text; it does not make it.
- Hook behaviour can be relied on, because it is exercised on every pull request.

## How we will check it

- `harness.yml` is a required check.
- A harness test attempts an edit and a shell write to each protected path in a sandboxed session and expects both to be refused.
- The scorecard reports overrides used and hooks that failed open.

## Revisit when

Protection blocks legitimate work often enough that overrides become routine, or a protected file needs frequent mechanical updates that should be generated instead.

## Sources

- Claude Code docs, "Configure permissions": deny-first rule precedence; `Edit(path)` rules; protected paths; Bash rules are not a security boundary; hook and rule precedence.
- Claude Code docs, "Hooks": exit code 2 blocks; project hooks in `.claude/settings.json`.
- GitHub docs on CODEOWNERS and branch protection.
