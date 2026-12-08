# TriageFlow

A comment autopilot for creators on Instagram and Facebook. Incoming comments pass through a cost-ordered cascade (rules, a calibrated classifier, then Claude) and are answered in the creator's voice, hidden, or left alone, with durable workflows on Temporal.

Status: early build. The specification is `docs/ARCHITECTURE.md`; decisions are in `docs/adr/`.

## Getting started

Needs Node 22+, pnpm (through corepack), and uv.

```bash
make setup     # dependencies and the shared-memory path, once per checkout
make dev       # local Postgres, Redis and Temporal (Docker), then every app with hot reload
make doctor    # is the toolchain installed and is every local service reachable?
make down      # stop the local services
make check     # lint, typecheck, folder structure and import boundaries, tests
```

| Path | What it is |
|---|---|
| `apps/api` | Hono service (so far: `GET /healthz`) |
| `apps/web` | Next.js dashboard (placeholder page) |
| `apps/worker-ts` | Temporal worker for workflows (entry point only) |
| `apps/worker-ml` | Python classifier worker (entry point only) |
| `packages/contracts` | Zod schemas shared across TypeScript code |
| `tools/structure-lint` | Folder-structure rules from ADR-0011 |

Other packages named in the spec are added with the work that first needs them.
