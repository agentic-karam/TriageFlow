---
description: Fix failing type, lint or build checks with minimal changes
---

Run `make check`. For each failure, hand it to the `build-error-resolver` agent, one failure at a time. Re-run `make check` at the end and report the result. If a failure needs a design change, stop and say so instead of forcing it.

Arguments: $ARGUMENTS
