# ADR-0026: Pull requests record the decisions made and the options rejected

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15.1, §16.8
- **Supersedes / superseded by:** none (adds to ADR-0013 and ADR-0024)

## Context

A pull request shows what was built. It does not show what was considered and turned down, what was tried and abandoned, or where the author quietly chose a default the spec did not give. Those are the parts a reviewer most needs and cannot recover from the diff. Until now rejected alternatives were one bullet inside the Solution section, easy to skip and often written as "simpler".

## Decision

1. Every pull request has a **Decisions** section, separate from Solution, as a table: the decision, what was chosen, and what was rejected and why.
2. It covers every real choice made while building, not only the design at the start:
   - design choices: where code lives, data shape, library, algorithm;
   - approaches tried or started and then dropped, with what caused the change;
   - departures from the ticket or the spec;
   - defaults picked where the spec was silent or ambiguous.
3. Every row names the option that lost and the specific reason. "Simpler" or "better" is not a reason.
4. Choices the owner should confirm are also stated at the top of the description.
5. Notes are kept during the work. The section is not reconstructed from memory at the end.
6. A change with no real choice says `None: <reason>`.
7. An architectural choice still gets an ADR; the table links to it instead of repeating it.

## Options considered

| Option | For | Against |
|---|---|---|
| A required Decisions table, checked by CI (chosen) | Rejected paths are visible and reviewable; hard to skip | More to write; a check can only test shape, not honesty |
| Keep rejected alternatives as a bullet in Solution | No change | Routinely thin or missing; mixes what was built with what was not |
| An ADR for every choice | Durable | Far too heavy for implementation-level choices |
| Rely on commit messages | No new section | Abandoned approaches rarely get a commit |

## Consequences

- Pull request descriptions get longer, in the place a reviewer reads first.
- The check verifies that the section exists and that each row has a rejected option and a reason. Whether the list is complete is for the reviewer, and the outcome reviewer, to judge.

## How we will check it

- `tools/pr-body-check` with tests, run by `pr-body-check.yml` on every pull request and on every edit of its description. It requires Why, Solution, Decisions, How it works, Evidence, Review and Risk; a Decisions row without a rejected option and reason fails.
- `/verify` drafts the section and runs the check; `/plan` starts the list.

## Revisit when

The section is routinely filled with trivia, or reviewers stop reading it.
