# ADR-0001: Record architecture decisions

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §16
- **Supersedes / superseded by:** none

## Context

TriageFlow is built largely with coding agents. Agents start each session without the history of why things are the way they are, and they will re-open settled questions or quietly contradict them unless the reasoning is written where they read it.

## Decision

We will record every significant decision as a numbered ADR in `docs/adr/`, following the process in `docs/adr/README.md`, and CI will require an ADR reference on changes to protected paths.

## Options considered

| Option | For | Against |
|---|---|---|
| ADRs in the repo (chosen) | Versioned with the code; readable by agents; reviewable in pull requests | Needs discipline; enforced by CI to compensate |
| Decisions in Notion only | Easy to write | Not visible to agents or reviewers at the point of change; drifts from code |
| No formal record | No overhead | Decisions get relitigated; agents contradict earlier choices |

## Consequences

Every protected change costs a few minutes of writing. In return, the spec, the ADRs, and the code can be checked against each other, and an agent can be told to read the relevant ADR before acting.

## How we will check it

`adr-check.yml` passes on every pull request. `/harness-audit` reports the share of protected-path pull requests that reference an ADR.

## Revisit when

The check is routinely bypassed, or ADRs are being written after the fact for more than a quarter of protected changes.
