---
paths:
  - "**/*.test.ts"
  - "**/*.test.mjs"
  - "**/test_*.py"
---

# Testing

- Tests are risk-based, not coverage-based: every policy row, workflows, contracts, security paths, and any new non-trivial logic.
- See a new test fail before it passes. Reproduce a bug with a failing test before fixing it.
- Read expected values from their source (the spec, the contract), not from the code under test.
- Tests that need Postgres or Redis are named `*.integration.test.ts` and run with `make test-integration`.
- Prefer table-driven cases; name each case for the behaviour, not the input.
