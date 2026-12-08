# ADR-0012: Independent per-service deployments

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15
- **Supersedes / superseded by:** none

## Context

The monorepo holds four deployable services (`web`, `api`, `worker-ts`, `worker-ml`) plus database migrations and infrastructure. Deploying all of them on every merge is slow, widens the blast radius of each change, and makes it unclear which change caused a regression.

## Decision

Each service is built, versioned, and deployed on its own. A merge redeploys a service only when that service is affected: its own files changed, or a workspace package it depends on changed.

- "Affected" is computed from the dependency graph (Turborepo for TypeScript, an explicit path list for Python), not from folder paths alone. A change in `packages/contracts` redeploys every service that imports it; a change only in `apps/web` redeploys only `web`.
- Each service has its own image, tagged with the commit SHA, its own staging and production deploy job, its own smoke test, and its own rollback.
- Database migrations and Terraform are separate deployables with their own jobs.
- Services must tolerate each other being one version apart, because they no longer ship together.

## Options considered

| Option | For | Against |
|---|---|---|
| Per-service, graph-based (chosen) | Fast; small blast radius; clear cause | Services run at mixed versions, so contracts must stay compatible |
| Deploy everything on every merge | Versions always match | Slow; every change risks every service |
| Path filters only | Simple | Misses shared-package changes, so dependents go stale |
| Split into separate repositories | Hard isolation | Loses shared contracts and atomic changes |

## Consequences

- Contract and schema changes are expand-then-contract: add the new shape, deploy consumers, then remove the old shape in a later change. `contracts.yml` checks backward compatibility against the versions currently deployed.
- Workflow changes use Temporal versioning so a new `worker-ts` can run alongside in-flight workflows started by the old one.
- `worker-ml` and `worker-ts` share only the `classifyComments` activity contract, which is versioned.
- A release is per service: `web-v1.4.0`, `api-v2.1.0`, and so on.

## How we will check it

- A pull request comment lists which services the change will deploy.
- A test in CI changes one file per service and asserts that only the expected deploy jobs are selected.
- The deploy dashboard shows the running version of each service per environment.

## Revisit when

Mixed-version incidents recur despite the compatibility checks, or the affected-detection logic becomes harder to trust than deploying everything.
