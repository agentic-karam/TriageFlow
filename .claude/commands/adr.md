---
description: Create, list, or supersede an architecture decision record
argument-hint: new "<title>" | list | supersede <number> "<title>"
---

Work with the decision records in `docs/adr/` (process: `docs/adr/README.md`).

- `new "<title>"`: run `node tools/adr/adr.mjs new "<title>"`. Then fill in every section of the new file from what was actually decided in this session: context as facts, the decision as numbered statements, the options that lost and why, consequences, how it will be checked, and when to revisit. Leave the status `Proposed`. Update the spec section it affects in the same change.
- `list`: run `node tools/adr/adr.mjs list` and show the result.
- `supersede <number> "<title>"`: create the new record as above, set its "Supersedes" line to the old number, and change only the old record's status line to `Superseded by NNNN` (and its row in the index). Never edit the old record's decision.

Finish by running `node tools/adr/adr.mjs check` and report its result.

Arguments: $ARGUMENTS
