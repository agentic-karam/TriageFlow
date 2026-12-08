# ADR-0018: Call Claude through the Anthropic API directly

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §4.3, §6, §13.6, §14.5
- **Supersedes / superseded by:** none

## Context

The adjudication tier, the reply agent, the integrity check, and the assistant all call Claude. The backend runs on GCP, where Claude is also available through Vertex AI.

## Decision

We will call Claude through the Anthropic API with the official TypeScript SDK. All calls go through one thin client module in `apps/worker-ts` and `apps/api` that sets the model tier, prompt caching, timeouts, and usage logging.

## Options considered

| Option | For | Against |
|---|---|---|
| Anthropic API directly (chosen) | Simplest; new models and features arrive first; one SDK | Separate billing; an API key to manage; traffic leaves GCP |
| Vertex AI | Billing and IAM inside GCP; no API key | Features and models can lag; different SDK surface |

## Consequences

- The Claude API key is a secret under ADR-0016, readable by `worker-ts` and `api` only.
- Model identifiers are configuration, not code, so a tier can be changed without a deploy of logic.
- Because every call goes through one module, moving to Vertex AI later is a contained change.

## How we will check it

- Usage and cost per call are recorded in `decisions.cost_usd` and the cost dashboard.
- A contract test runs the adjudication and reply prompts against the pinned models on every prompt change (`make prompt-eval`).

## Revisit when

GCP-only billing or data-residency becomes a requirement, or rate limits on the direct API constrain throughput.
