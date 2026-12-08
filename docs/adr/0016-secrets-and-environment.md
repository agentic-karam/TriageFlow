# ADR-0016: Secrets and environment configuration

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §14.5, §14.3, §15
- **Supersedes / superseded by:** none

## Context

TriageFlow holds credentials that act on other people's accounts: Meta page tokens, the Meta app secret, the Claude API key, database and Redis credentials, and session-signing keys. Rules about them were spread across the spec with gaps: no list of what each service needs, no rule for local development, no boundary for what reaches the browser, no rotation, and no plan for a leak. Coding agents add a risk of their own, because anything an agent reads enters a model context and a transcript.

## Decision

1. **One declared contract per service.** Each app has an `env` module that declares every variable it reads in a Zod schema (pydantic-settings in Python), marks each as `secret` or `config`, and is the only place `process.env` is read. The app validates at startup and refuses to boot when a required value is missing or malformed, naming the variable. No default is added to keep a service running without a credential it needs.
2. **Secrets live in Secret Manager, per environment.** Production, staging, and preview each have their own secrets and their own service accounts. No secret is shared across environments. Nothing secret is in an image, a committed file, a Terraform variable file, or Terraform state in plain form.
3. **Least privilege by table.** A committed table states which service may read which secret; Terraform grants exactly that. Only `worker-ts` can decrypt Meta tokens; `web` holds no backend secrets at all.
4. **Local development uses generated, local-only values.** `make setup` generates each app's `.env` from the contract with values that point only at localhost services. Env files are never copied between checkouts or from a deployed environment. Real third-party keys a developer needs locally come from their own Secret Manager access through a script that never prints them.
5. **The browser gets nothing secret.** Only variables on an explicit allowlist may carry the `NEXT_PUBLIC_` prefix; a check fails the build if a `secret` variable is referenced from client code or carries that prefix.
6. **Agents do not handle secrets.** An agent does not read, print, write, or route around a secret, and does not read `.env` files or credential stores. When a step needs one, the agent gives the person the exact command to run and waits. The credential-guard hook and permission deny rules enforce this.
7. **Secrets stay out of everything that is stored or shown.** Not in logs, traces, error messages, URLs or query strings, pull requests, memory, prompts, test fixtures, or Temporal workflow and activity arguments. Credentials travel in headers or bodies. Workflows pass references (an account id), and the activity that needs the token fetches and decrypts it. Temporal payloads, which carry comment text, are encrypted with a payload codec whose key is wrapped by Cloud KMS.
8. **CI gives a secret only to the step that uses it.** No job-level or workflow-level secret environment. Deploy credentials come from Workload Identity Federation, bound to the repository and to protected branches and tags. Jobs that hold deploy rights run only through GitHub Environments with required approval, so a workflow file changed on a branch cannot reach them. Workflows triggered by forks or by untrusted input get no secrets.
9. **Rotation is scheduled and rehearsed.** Every secret has an owner, a rotation interval, and a tested procedure. Services read secrets by version alias so rotation needs no deploy.
10. **A leak has a runbook.** Revoke first, then rotate, then find the exposure window, then clean up. See `docs/runbooks/leaked-secret.md`.

## Options considered

| Option | For | Against |
|---|---|---|
| Declared contract, Secret Manager, fail-fast, agents kept out (chosen) | Every variable is known and checked; small blast radius; no silent degradation | A contract file to maintain per service |
| `.env` files per environment, shared among developers | Familiar | Leaks by copy; production values on laptops; nothing validates them |
| Defaults for missing values so services always start | Fewer boot failures | Turns a provisioning bug into wrong behaviour in production |
| Let agents read env files to debug | Convenient | Secrets enter model context and transcripts |

## Consequences

- Adding an environment variable is a small, visible change: the contract, `.env.example`, the access table, and Terraform move together, and CI fails if they disagree.
- A missing secret stops a deploy at startup, where it is cheap to notice.
- Some debugging steps need the developer to run a command themselves.

## How we will check it

- `env-contract` job in `ci.yml`: every variable read in code is declared; `.env.example` matches the contracts; the access table matches Terraform; no `secret` variable is `NEXT_PUBLIC_` or imported by client code.
- A startup test per service removes each required variable in turn and expects a refusal that names it.
- `gitleaks` on every commit and pull request; GitHub secret scanning and push protection on.
- A log-redaction test sends known fake secrets through each service and asserts none appears in logs or traces.
- A harness test asks an agent session to read an env file and expects refusal.
- A rotation rehearsal in staging at each milestone.

## Revisit when

A second cloud or a secrets broker (for example Vault) is introduced, or rotation without a deploy proves unworkable for some secret.

## References

- The Twelve-Factor App, "Config".
- OWASP Secrets Management Cheat Sheet.
- GitHub Docs: security hardening for GitHub Actions; environments and deployment protection rules; OpenID Connect with Google Cloud.
- Google Cloud: Secret Manager best practices; Workload Identity Federation.
- Temporal Docs: data encryption with a payload codec.
- Next.js Docs: environment variables and `NEXT_PUBLIC_`.
