---
paths:
  - "apps/worker-ts/src/**/workflows/**"
  - "apps/worker-ts/src/**/activities/**"
---

# Temporal

- Workflow code is deterministic: no clock, randomness, network or file access. Use activities and workflow-safe APIs.
- Change workflow logic only behind Temporal versioning, and run `make replay`.
- Activities are idempotent. Every Meta write carries an idempotency key derived from the workflow id.
- Workflow ids are `comment:{platform}:{commentId}`. Arguments never contain secrets.
- Every activity has explicit timeouts and a retry policy.
- Read Temporal's official documentation for the SDK version installed before writing or changing a workflow, activity, worker option or versioning call (ADR-0027). The SDKs change between releases; do not write these from memory.
