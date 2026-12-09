<!-- First line: anything the reviewer must decide, or "Nothing to decide." -->

## Why

<!-- The problem this solves, and the root cause for a fix. Link the task. Reference ADRs for protected paths. -->

## Solution

<!--
The approach, in plain words, before any code detail.
- What the change does about the problem, and why this approach.
- What was deliberately left out.
- New dependencies, and the justification for each.
-->

## Decisions

<!--
Every real choice made while building this, one row each (ADR-0026). Include:
- design choices (where code lives, data shape, library, algorithm);
- approaches you tried or started and then dropped, and what made you drop them;
- places you departed from the ticket or the spec, and why;
- defaults you picked where the spec was silent or ambiguous. Put those the owner should confirm at the very top of this description too.
"Rejected, and why" is required in every row: name the option that lost and the specific reason, not "simpler" or "better".
For a change with no real choice: write "None: <reason>".
-->

| Decision | Chosen | Rejected, and why |
| -------- | ------ | ----------------- |
|          |        |                   |

## How it works

<!--
An in-depth walkthrough a reader can follow without opening the diff first. Explain behaviour and reasoning; do not list edits.
1. Where to start reading: the entry point (route, workflow, component) and the order to read the files in.
2. The flow, step by step: what happens from trigger to outcome, naming each unit by path (`apps/api/src/features/...`).
3. Data: what is read, written, or sent; schema or contract changes; what is stored where.
4. Decisions inside the code: non-obvious choices, invariants the code relies on, and why.
5. Failure paths: what happens on errors, retries, timeouts, duplicates, and partial failure.
6. Boundaries touched: other features or services this calls or changes, and how compatibility is kept.
7. A diagram (Mermaid) when the change crosses services or adds a workflow.
Depth scales with the change: a one-line fix needs two sentences; a new workflow needs every item.
-->

## Evidence

<!-- One line per proof level (ADR-0013). Command, commit, result or link. Use "not owed: <reason>" where it applies. -->

- Screenshot and recording of the feature running (ADR-0024; embed from the `pr-evidence` branch, or "not owed: <reason>"):
- Documentation consulted (ADR-0027; official docs for the version in use: source, version, date read; list what stayed unconfirmed; or "not owed: <reason>"):
- P0 Assumption check:
- P1 Static:
- P2 Unit (include the red run for new or changed tests):
- P3 Integration:
- P4 End to end (screenshots, both themes):
- P5 Outcome review:
- Accessibility (WCAG 2.1 AA; interface changes, else "not owed"): axe result, keyboard-only flow, screen-reader pass if a milestone:

- Not verified or blocked (each has a row in `docs/verification-debt.md`, or "nothing"):

## Review

<!-- Each reviewer finding: fixed in <commit>, or not fixed because <reason>. -->

## Risk

<!-- What could break, who would notice, how to roll back. -->
