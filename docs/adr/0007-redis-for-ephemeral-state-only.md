# ADR-0007: Redis for ephemeral state only

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §14.2
- **Supersedes / superseded by:** none

## Context

The system needs fast shared counters, rate limits, deduplication, and live fan-out. It already has Temporal for durable state and Postgres for records, and a second source of truth invites inconsistency.

## Decision

We will use Redis (Memorystore) only for state that can be lost and rebuilt: webhook dedup keys, token buckets, budget counters, burst detection, pub/sub for the live dashboard, hot caches, and short locks. Every key has a TTL and a documented rebuild path.

## Options considered

| Option | For | Against |
|---|---|---|
| Redis for ephemeral state (chosen) | Fast; simple failure story | Budget counters can undercount briefly after a failover; reconciled from Postgres |
| Redis as a job queue too | One less concept | Duplicates Temporal; weaker durability |
| Postgres for everything | One datastore | Rate limiting and fan-out are a poor fit |

## Consequences

Losing Redis degrades speed and briefly loosens limits, but does not lose or duplicate work, because Temporal workflow IDs and activity idempotency keys are the real guards.

## How we will check it

A chaos test flushes Redis during a simulator run and asserts no duplicate replies and no lost comments.

## Revisit when

We find ourselves needing durability or ordering guarantees from Redis.
