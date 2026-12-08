# ADR-0002: Polyglot workers joined by Temporal

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §2.1, §8
- **Supersedes / superseded by:** none

## Context

Product code, the frontend, and the Claude integration are best served by TypeScript. Classifier training, calibration, and metrics are best served by Python and scikit-learn. The pipeline is long-running, waits on people, and must survive crashes.

## Decision

We will run a TypeScript Temporal worker for workflows and product activities and a Python Temporal worker for classifier activities, on separate task queues. The two communicate only through Temporal activities.

## Options considered

| Option | For | Against |
|---|---|---|
| TS workflows + Python ML activities (chosen) | Right tool per tier; no extra service-to-service API; durable by default | Two toolchains and two images |
| All TypeScript | One language | Weaker calibration and metrics tooling; more hand-written ML code |
| All Python | Strong ML | Splits types from the frontend; weaker fit for the web stack |
| Python model behind an HTTP service | Familiar | Another API to secure, version, and retry by hand |

## Consequences

CI, linting, and dependency management exist twice. The activity contract (`classifyComments`) becomes a versioned interface that both sides test against.

## How we will check it

A contract test runs the real Python activity from a TypeScript workflow in the Temporal test environment on every pull request touching either side.

## Revisit when

The Python side shrinks to inference only and an ONNX export served from TypeScript would remove a whole worker.
