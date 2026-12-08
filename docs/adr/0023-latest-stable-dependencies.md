# ADR-0023: Dependencies stay on the latest stable version

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15, §3
- **Supersedes / superseded by:** none

## Context

The owner requires the latest version of every package; stale library versions are not acceptable. Falling behind compounds: each skipped major makes the next upgrade harder and leaves known vulnerabilities in place. The opposite risk is real too: a new major can break a tool that has not caught up.

## Decision

1. **Every direct dependency, in every language, is on its latest stable release.** This covers npm packages, Python packages, the package managers, Node and Python themselves (latest active LTS for Node, latest stable Python supported by our dependencies), GitHub Actions, base images, and Terraform providers. Pre-releases are not used. "Latest" means the newest release that is at least 24 hours old: pnpm's release-age window stays on, because brand-new releases are where hijacked packages show up, and it is never relaxed with per-package exclusions.
2. **Add with the resolver, never from memory.** A dependency is added with the package manager's add command so the current latest is resolved. Version numbers are not typed by hand, and an agent does not pick a version it remembers.
3. **Lockfiles pin exact versions** for reproducible builds; freshness comes from frequent updates, not loose ranges.
4. **Updates are automated and continuous.** Renovate opens update pull requests as releases appear, grouped sensibly; patch and minor updates merge automatically when all checks pass; majors get a pull request that a person merges.
5. **Freshness is a gate.** A `deps-fresh` check fails when any direct dependency is behind its latest stable release for more than 7 days without a listed exception.
6. **When latest breaks something, replace the laggard.** If the latest version of package A is incompatible with tool B, B is the one that gives way: drop or replace B, or write the small piece ourselves. Holding A back is the last resort and requires an entry in `dependency-exceptions.json` with the reason, an owner, and a review date no more than 30 days out.
7. **Fewer dependencies is still the rule** (ADR-0009). Staying current is cheaper with less to keep current.

## Options considered

| Option | For | Against |
|---|---|---|
| Latest stable, automated, gated, with dated exceptions (chosen) | Never far behind; security fixes arrive quickly; upgrades stay small | More update pull requests; occasional breakage from fresh majors, caught by CI |
| Pin and upgrade quarterly | Calm | Large, risky upgrade batches; stale in between |
| Loose ranges without a lockfile | Always newest | Builds are not reproducible |
| Allow pre-releases | Earliest access | Instability with no benefit to the product |

## Consequences

- CI must be trustworthy, because it is what makes automatic merging safe.
- Tools that lag behind new majors are liabilities. Already seen during scaffolding: the import-boundary checker did not support the current TypeScript major, so the boundary rules are implemented in our own `tools/structure-lint` instead.
- Fresh majors occasionally need code changes; those arrive as ordinary pull requests.

## How we will check it

- `deps-fresh` job in `ci.yml` and on a daily schedule: `pnpm outdated` and the equivalent for Python, compared against `dependency-exceptions.json`; fails on any unlisted stale direct dependency.
- Renovate dashboard issue shows pending updates; the harness scorecard records how many dependencies are behind and the oldest exception.
- `harness.yml` fails if an exception is past its review date.

## Revisit when

Automatic merges cause repeated production incidents, or the volume of update pull requests outgrows CI capacity.
