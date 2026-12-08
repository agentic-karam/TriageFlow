# ADR-0006: GCP hosting; Temporal self-hosted on GKE

- **Status:** Proposed
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §14, §20
- **Supersedes / superseded by:** none

## Context

The requirement is that everything runs on GCP services. Temporal has no GCP-managed offering; the choices are self-hosting or Temporal Cloud.

## Decision

We will host web and API on Cloud Run, workers and the Temporal server on GKE Autopilot, data in Cloud SQL and Memorystore, and artifacts in Cloud Storage. Temporal is self-hosted with the official Helm chart, with its own Cloud SQL instance.

## Options considered

| Option | For | Against |
|---|---|---|
| Temporal on GKE (proposed) | Everything inside GCP; no per-action pricing | Upgrades, schema migrations, capacity, and on-call are ours |
| Temporal Cloud | No operations; quick to start | One non-GCP dependency; usage-based cost |
| Replace Temporal with Cloud Workflows + Pub/Sub | Fully managed GCP | Loses signals, long waits, replay, and the SDK model the design relies on |

## Consequences

We own Temporal upgrades and persistence. Local development is unaffected because it uses the Temporal dev server.

## How we will check it

A staging game day: kill a worker and the Temporal frontend mid-workflow and confirm in-flight CommentWorkflows complete. Track hours spent operating Temporal per month.

## Revisit when

Operating Temporal costs more than a few hours a month, or an incident is caused by our own Temporal operations. This ADR stays Proposed until confirmed by the owner.
