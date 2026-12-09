# ADR-0027: Check official documentation for the version in use before writing code

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15.1, §16.8
- **Supersedes / superseded by:** none (sharpens the P0 level of ADR-0013)

## Context

A model's knowledge of a library or API is a snapshot from its training data. This project requires the latest version of everything (ADR-0023), so that snapshot is behind by construction. It has already cost us: the Meta webhook parser was written from memory and was wrong in three ways that only reading Meta's documentation revealed, and a container image tag was typed from memory. The same risk applies to Temporal's SDKs, Python libraries, Next.js, Drizzle, Zod, Hono, Redis, and every GitHub Action.

## Decision

1. **Before writing code that uses an external library, framework, service, API, CLI, or file format, read its official documentation for the version in use.** Internal knowledge is a starting point for what to look up, never the source for a signature, a payload shape, a configuration key, a default, or a version number.
2. **Order of sources.** First the documentation shipped with the installed version (the package's own docs, types and changelog in `node_modules` or the Python environment). Then the vendor's official documentation site for that version. Then the official repository's release notes and source. Blog posts, forum answers and third-party tutorials do not count.
3. **Check the version.** Confirm which version is installed or current before reading, and read the documentation for that version. If the documentation read is for another version, or is a cached copy, say so.
4. **Applies to everything external:** Temporal (TypeScript and Python SDKs, server, CLI), Python libraries (scikit-learn and the rest of the training stack), Meta's Graph API and webhooks, the Claude API and SDK, Next.js, React, Hono, Drizzle, Zod, Redis, Postgres, Terraform providers, GitHub Actions, and Claude Code's own harness features.
5. **Record it.** The pull request's Evidence section has a "Documentation consulted" line: what was read, for which version, and the date. What could not be confirmed is listed as unconfirmed, and the code that depends on it is marked.
6. **When documentation cannot be reached,** say so, mark the code with `shortcut: written without the official docs, confirm against <source>`, and list it in the pull request. Do not present it as verified.
7. **Not owed** for a change that uses no external interface beyond what the same file already uses unchanged (a rename, a pure function over our own types).

## Options considered

| Option | For | Against |
|---|---|---|
| Docs first, recorded in the pull request, checked for presence by CI (chosen) | Catches stale knowledge before it ships; leaves a trail | Slower; a check can confirm the line exists, not that the reading was careful |
| Rely on tests to catch wrong usage | No extra step | Tests written from the same wrong belief pass; this is exactly what happened with the Meta parser and simulator agreeing with each other |
| A curated internal summary of each dependency | Fast to read | Goes stale the same way a model does, and has to be maintained |
| Only for "risky" integrations | Less work | The container tag and Action versions were not thought risky either |

## Consequences

- More reading before writing, and occasional surprises that change a plan.
- Sessions without network access to a vendor's site must say so instead of guessing.
- Documentation shipped inside an installed package becomes the preferred source, because it matches the installed version exactly.

## How we will check it

- `pr-body-check` requires a "Documentation consulted" line in Evidence with a source, or `not owed: <reason>`.
- `/plan` lists the documentation to read before any code; `/verify` records what was read.
- Reviewers treat a call into an external interface with no documentation line as a finding.

## Revisit when

The line is routinely "not owed" on changes that plainly use external interfaces, or a better source of version-exact documentation becomes available to agents.
