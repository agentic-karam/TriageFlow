# ADR-0014: Review is independent of the author

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16.9, §16.3
- **Supersedes / superseded by:** none

## Context

A model asked to review work it just produced tends to defend it: it already judged the output good when it wrote it. Research on LLM evaluators reports self-preference, where a model rates its own output above equivalent work by others. A reviewer that shares the author's conversation also shares the author's assumptions, so it approves the same mistake. Claude Code's guidance points the same way: have the diff reviewed "in a fresh subagent that never saw your conversation", and give a reviewer read-only tools so the limit is enforced rather than requested.

## Decision

No agent reviews its own work, and reviewers are given the artefact, not the author's account of it.

1. **Fresh context.** Every reviewer runs as a subagent with a new context. It never receives the author's conversation, plan, or explanation.
2. **Minimal, fixed inputs.** A code reviewer gets the base and head commit, and reads the code, the spec section, and the ADRs itself. It does not get the pull request's "why" text.
3. **Read-only.** Reviewer agents have `Read`, `Grep`, `Glob`, and read-only `Bash`. They cannot edit.
4. **Findings need a receipt.** Each finding cites a file and line and a concrete case ("this input leads to this wrong result"), and the reviewer checks it (a grep, a test run, a trace) before reporting. Findings that cannot be shown are dropped. Style is out of scope; lint owns it.
5. **Outcome review is blind to the diff.** For creator-facing changes, a reviewer uses the running app against the relevant spec section and `DESIGN.md`, without seeing the diff or the source. It reports what a creator would notice.
6. **Objective gates first.** Review starts only after format, lint, types, and tests pass, so reviewers spend attention on what tools cannot check.
7. **The author answers every finding** by fixing it or by recording in the pull request why not. A person merges.

Where a second model family is available for review, it may be used for blocking findings; independence of context matters more than the choice of model.

## Options considered

| Option | For | Against |
|---|---|---|
| Fresh-context, read-only, receipt-bearing reviewers (chosen) | Removes shared assumptions; findings are checkable | A subagent run per review |
| Ask the authoring session to double-check | Free | Produces justification, not review |
| Reviewer sees the author's reasoning | Faster orientation | Inherits the author's blind spots |
| Human review only | Highest trust | Does not scale to every change |

## Consequences

- Reviewer agent files state their inputs explicitly and refuse extra context.
- Some findings will be things the author already considered; the pull request records the answer once.
- The outcome reviewer needs the local stack running, which ties it to P4/P5 in ADR-0013.

## How we will check it

- A harness test asserts every reviewer agent has no edit tools and that `/code-review` passes only commit ids.
- The share of review findings that carry a file, line, and case is reported in the harness scorecard.

## Revisit when

Reviewers miss defects that author context would have caught more often than they catch defects it would have hidden.

## Sources

- Claude Code docs, "Best practices": review in a fresh subagent; read-only reviewer agents; review against the spec and skip style.
- Panickssery et al., 2024, on LLM evaluators recognising and favouring their own output.
- Public write-ups on cross-context and adversarial review of AI-written code.
