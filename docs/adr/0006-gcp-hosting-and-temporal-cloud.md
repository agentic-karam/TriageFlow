# ADR-0006: GCP hosting, with Temporal Cloud for orchestration

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §2, §14, §14.5
- **Supersedes / superseded by:** none

_This record was Proposed with self-hosted Temporal on GKE. The owner chose Temporal Cloud before acceptance._

## Context

The services run on GCP. Temporal has no GCP-managed offering, so the choice is between operating the Temporal server ourselves on GKE and using Temporal Cloud. This is a one-person project, and operating Temporal (upgrades, schema migrations, capacity, on-call) is real, recurring work that produces no product value.

## Decision

We will host web and API on Cloud Run, the two workers on GKE Autopilot, data in Cloud SQL and Memorystore, and artifacts in Cloud Storage. Orchestration uses **Temporal Cloud**: one namespace per environment (staging, production), with workers connecting outbound from GCP. Local development keeps using the Temporal dev server.

Temporal Cloud is the one runtime dependency outside GCP. Because workflow inputs include comment text, payloads are encrypted before they leave our workers, with a payload codec whose key is wrapped by Cloud KMS (ADR-0016), so Temporal Cloud stores only ciphertext.

## Options considered

| Option | For | Against |
|---|---|---|
| Temporal Cloud (chosen) | No server operations; quick to start; managed upgrades and availability | One non-GCP dependency; usage-based cost per action; data leaves GCP, mitigated by payload encryption |
| Temporal self-hosted on GKE | Everything inside GCP; no per-action pricing | Upgrades, persistence, capacity, and on-call are ours |
| Cloud Workflows + Pub/Sub | Fully managed GCP | Loses signals, long waits, replay, and the SDK model the design relies on |

## Consequences

- No Temporal server, Helm chart, or Temporal database to run. `infra/k8s` holds only the worker deployments.
- New secrets: Temporal Cloud credentials per environment (API key or mTLS client certificate), read only by the workers and the API.
- Cost scales with workflow actions, which makes the micro-batching lever in spec §8.4 a cost control as well as a scale control.
- The payload codec moves from "should" to "must" and ships with the first workflow.
- With no Temporal server to host, GKE exists only for two workers. Whether they can run on Cloud Run instead is evaluated when the infrastructure is built.

## How we will check it

- A test asserts that a workflow's stored history contains no plaintext comment text.
- A staging game day: kill a worker mid-workflow and confirm in-flight `CommentWorkflow`s complete.
- Temporal Cloud actions and cost per 10,000 comments are tracked in the cost dashboard.

## Revisit when

Temporal Cloud cost per comment exceeds the budget in spec §18 after micro-batching, or a requirement appears that data must not leave GCP even encrypted.
