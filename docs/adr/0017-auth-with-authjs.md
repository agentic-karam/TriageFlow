# ADR-0017: Sign-in with Auth.js

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §13.4
- **Supersedes / superseded by:** none

## Context

Creators sign in to TriageFlow, then connect Meta accounts as a separate step. The app needs sessions, Google and email sign-in, and room for team members later. Options were a library inside the app or GCP's managed identity service.

## Decision

We will use Auth.js v5 in the web app, with Google and email magic-link sign-in and database sessions in Postgres. TriageFlow sign-in stays separate from the Meta connection.

## Options considered

| Option | For | Against |
|---|---|---|
| Auth.js (chosen) | Runs in the app; sessions in our own Postgres; no extra service; well supported in Next.js | We own session security configuration and upgrades |
| GCP Identity Platform | Managed; GCP-native | Another service and SDK to configure; user data in a second store |
| Facebook Login as the only sign-in | One step for creators | Ties identity to Meta; blocks team members and future platforms |

## Consequences

- Session and signing keys are secrets under ADR-0016.
- The API verifies sessions issued by the web app; that contract lives in `packages/contracts`.
- An email provider is needed for magic links.

## How we will check it

- End-to-end test: sign in, session persists, sign out invalidates it.
- Security review of cookie flags, CSRF protection, and session rotation before launch.

## Revisit when

Enterprise sign-in (SAML, SCIM) is required, or session handling becomes a recurring source of bugs.
