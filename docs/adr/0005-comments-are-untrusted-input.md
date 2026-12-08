# ADR-0005: Comments are untrusted input; separation of duties

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §7
- **Supersedes / superseded by:** none

## Context

The system reads text written by anyone on the internet and can post publicly as the creator. That combination is the textbook setting for prompt injection.

## Decision

We will treat comment text as data that never selects an action. Components that read comment text (the adjudicator and the reply agent) have no tools and cannot act; the policy engine that chooses the action never receives comment text; posting and hiding are separate activities that execute only the policy engine's decision. Every reply passes an outbound integrity check before it is posted.

## Options considered

| Option | For | Against |
|---|---|---|
| Structural separation + integrity check (chosen) | Defence does not depend on a prompt holding | More components; one extra small model call per reply |
| Prompt-level instructions only | Cheap | Known to fail against determined inputs |
| Human approval of every reply | Strong | Contradicts ADR-0004 |

## Consequences

The reply agent cannot be given tools later without revisiting this ADR. The assistant's tool results that include comments must be marked untrusted as well.

## How we will check it

The injection suite in `ml/eval/injection/` runs in CI against the full pipeline; the pass condition is zero attacker-controlled actions. A lint rule forbids importing comment text types into `packages/policy`.

## Revisit when

The suite records an attacker-controlled action, or a feature requires a text-reading component to call tools.
