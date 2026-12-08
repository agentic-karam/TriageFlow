# Architecture Decision Records

TriageFlow is built ADR-first. A decision that shapes the system is written down before the code that depends on it, and the record is what coding agents and people read to learn why the system is the way it is.

## When an ADR is required

Write one before merging a change that does any of the following:

- Adds, removes, or swaps a service, datastore, queue, framework, or external dependency.
- Changes a contract in `packages/contracts`, a database table, or a workflow's signal, query, or ID scheme.
- Changes the action policy: a new label, a new action, or a new reason to HOLD (spec §5.3).
- Changes a security or privacy boundary: who can read comment text, tokens, or another workspace's data.
- Changes a promotion gate, an evaluation metric, or a model tier used in production.
- Reverses or weakens an earlier ADR.
- Adds a rule or hook that blocks work, or changes a protected harness path (ADR-0015).

Not required: bug fixes, refactors that keep behaviour, UI changes that stay inside `DESIGN.md`, dependency patch bumps.

If you are unsure, write a short one. A ten-line ADR is fine.

## Lifecycle

`Proposed` → `Accepted` → (`Superseded by NNNN` | `Deprecated`)

- An ADR is opened as `Proposed` in the same pull request as the first code that needs it, or in its own pull request ahead of the work.
- Merging the pull request accepts it. The status line is updated in that merge.
- Accepted ADRs are never edited to change the decision. To change course, write a new ADR that supersedes the old one, and update the old one's status line only.
- Every ADR lists how the decision will be checked (a test, a CI gate, a metric) and what would make us revisit it.

## Workflow

1. `/adr new "<title>"` creates the next numbered file from `0000-template.md` and adds it to the index below.
2. Fill it in. Keep Context factual, keep Options honest (include the one you rejected and why).
3. Reference the ADR number in the pull request title or body: `feat(policy): add like-only action (ADR-0012)`.
4. CI (`adr-check.yml`) fails a pull request that touches a protected path without referencing an ADR, and checks that the index, numbering, and status lines are consistent.
5. After merge, update the affected section of `docs/ARCHITECTURE.md` in the same pull request so the spec and the ADRs never disagree.

Protected paths: `tools/structure-lint/**`, import-linter config, `packages/contracts/**`, `packages/policy/**`, `packages/db/schema/**`, `apps/worker-ts/src/workflows/**`, `infra/terraform/**`, `.github/workflows/deploy-*.yml`, `.claude/settings.json`, `.claude/hooks/**`, `.claude/rules/**`, `ml/eval/gates/**`, `ml/eval/heldout/**`.

## Index

| ADR | Title | Status |
|---|---|---|
| [0001](0001-record-architecture-decisions.md) | Record architecture decisions | Accepted |
| [0002](0002-polyglot-workers-over-temporal.md) | Polyglot workers joined by Temporal | Accepted |
| [0003](0003-three-tier-cascade.md) | Three-tier moderation cascade with calibrated routing | Accepted |
| [0004](0004-auto-send-by-default.md) | Auto-send replies by default; narrow HOLD list | Accepted |
| [0005](0005-comments-are-untrusted-input.md) | Comments are untrusted input; separation of duties | Accepted |
| [0006](0006-gcp-hosting-and-temporal-cloud.md) | GCP hosting, with Temporal Cloud for orchestration | Accepted |
| [0007](0007-redis-for-ephemeral-state-only.md) | Redis for ephemeral state only | Accepted |
| [0008](0008-harness-memory-and-self-improvement.md) | Shared, committed memory and a gated self-improvement loop | Accepted |
| [0009](0009-ponytail-smallest-complete-change.md) | Ponytail (smallest complete change) is mandatory in every service | Accepted |
| [0010](0010-harness-sources-adopt-adapt-write.md) | Harness sources: what we adopt, adapt, and write ourselves | Accepted |
| [0011](0011-nested-feature-first-folder-structure.md) | Nested, feature-first folder structure with enforced import boundaries | Accepted |
| [0012](0012-independent-per-service-deployments.md) | Independent per-service deployments | Accepted |
| [0013](0013-proof-of-change.md) | Every change ships with proof that it works | Accepted |
| [0014](0014-independent-review.md) | Review is independent of the author | Accepted |
| [0015](0015-protected-and-tested-harness.md) | The harness is protected from the agents it governs, and is itself tested | Accepted |
| [0016](0016-secrets-and-environment.md) | Secrets and environment configuration | Accepted |
| [0017](0017-auth-with-authjs.md) | Sign-in with Auth.js | Accepted |
| [0018](0018-claude-via-anthropic-api.md) | Call Claude through the Anthropic API directly | Accepted |
| [0019](0019-motion-and-effect-libraries.md) | Motion and effect libraries for the web app | Accepted |
| [0020](0020-frontend-performance-architecture.md) | Frontend performance architecture | Accepted |
| [0021](0021-keyword-replies.md) | Keyword replies: creator-defined instant responses | Accepted |
| [0022](0022-accessibility-wcag-2-1-aa.md) | Accessibility: WCAG 2.1 AA, enforced on every change | Accepted |
| [0023](0023-latest-stable-dependencies.md) | Dependencies stay on the latest stable version | Accepted |
| [0024](0024-visual-evidence-on-every-pull-request.md) | Every pull request shows the change: a screenshot and a recording | Accepted |
| [0025](0025-database-schema-conventions.md) | Database schema conventions and the first migration | Accepted |
| [0026](0026-pull-requests-record-the-decisions-made-and-the-options-rejected.md) | Pull requests record the decisions made and the options rejected | Proposed |
| [0027](0027-check-official-documentation-for-the-version-in-use-before-writing-code.md) | Check official documentation for the version in use before writing code | Proposed |
| [0028](0028-empty-lines-between-statements-of-different-kinds.md) | Empty lines between statements of different kinds | Proposed |
