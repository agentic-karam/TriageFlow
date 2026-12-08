---
description: Run the proof levels the change owes and draft the pull request sections
---

1. Work out which proof levels the diff owes (ADR-0013): static always; unit for logic; integration for workflows, routes, database or Redis; end to end for anything a creator sees.
2. Run them: `make check`, `make test-integration`, and the feature itself. For each new or changed test, show it failing without the change.
3. Capture a screenshot and a recording of the feature running (ADR-0024) and push them to the `pr-evidence` branch under `pr-<number>/`.
3a. Write the "Documentation consulted" line: each official source read, its version, the date, and what stayed unconfirmed (ADR-0027).
4. Draft the pull request's Solution, Decisions, How it works and Evidence sections from the final code. Decisions lists every real choice made during the work with the option that lost and why (ADR-0026): include approaches tried and dropped, departures from the ticket or spec, and defaults chosen where the spec was silent. Run `node tools/pr-body-check/pr-body-check.mjs <file>` on the draft. Write what was not run or not verified as plainly as what was.

Arguments: $ARGUMENTS
