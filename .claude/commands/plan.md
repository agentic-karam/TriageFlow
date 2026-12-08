---
description: Plan a change against the spec and the decision records before writing code
---

1. Read the spec section for the area (`docs/ARCHITECTURE.md`) and list the ADRs that govern it (`node tools/adr/adr.mjs list`). State whether this change needs a new ADR.
2. List every place the change must reach: contracts first, then callers, tests, fixtures, migrations, docs.
3. Give the smallest design that fully solves it, and what you are leaving out. List each alternative you rejected with the specific reason; these become the first rows of the pull request's Decisions section, and you add to them as you build (ADR-0026).
4. Name the proof levels the change owes (ADR-0013) and how each will be shown, including the screenshot and recording (ADR-0024).
5. For anything that changes a contract, table, workflow interface, policy or boundary, hand the plan to the `architect` agent before building.
Do not write code in this command.

Arguments: $ARGUMENTS
