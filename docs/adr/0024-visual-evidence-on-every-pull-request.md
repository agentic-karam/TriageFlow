# ADR-0024: Every pull request shows the change: a screenshot and a recording

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §15, §16.8
- **Supersedes / superseded by:** none (adds to ADR-0013)

## Context

ADR-0013 requires evidence as commands and results. Text evidence is easy to skim past and easy to overstate; a reviewer on a phone cannot run anything. Seeing the feature work, or fail, takes seconds.

## Decision

Every pull request that adds or changes a feature attaches at least one **screenshot** and one **recording** of that feature running, embedded in the pull request's Evidence section.

- **Interface changes:** screenshots in light and dark themes, and a recording of the flow from the user's first action to the outcome, taken with Playwright against the local stack.
- **Everything else** (API, workflow, tooling, infrastructure): a screenshot and a recording of the command or request that proves the behaviour, with its real output.
- **Honest capture.** The media shows the commit under review, unedited. If part of the feature could not be run where the pull request was prepared, the recording shows what did run and the Evidence section says what did not.
- **Storage.** Files are pushed to the `pr-evidence` branch under `pr-<number>/` and embedded by URL, so `main` carries no binary evidence. Recordings are GIFs so they play inline; keep each under 5 MB.
- **Never in the media:** secrets, tokens, real user data, or real comment text.
- **Not owed** only for changes with no behaviour to show (documentation, comments, dependency bumps with no visible effect); the Evidence line says so with the reason.

## Options considered

| Option | For | Against |
|---|---|---|
| Screenshot and recording on every feature pull request, stored on a side branch (chosen) | Reviewable anywhere; keeps `main` small; works from an agent session | One more step per pull request; a long-lived evidence branch |
| Text evidence only (ADR-0013 as it was) | Least work | Easy to overstate; nothing to look at |
| Commit media into `main` | Simple links | Permanent repository bloat |
| Upload through the GitHub web editor | No branch | Not possible from an agent or CI session |

## Consequences

- Pull requests take slightly longer to prepare.
- Backend work needs a presentable way to show itself; a terminal capture is enough.
- The `pr-evidence` branch grows; it can be pruned of old folders at any time without touching history that matters.

## How we will check it

`pr-body-check.yml` fails a pull request whose Evidence section has neither an embedded image and recording nor a "not owed" line with a reason. The outcome reviewer (ADR-0014) compares the media to the spec section.

## Revisit when

GitHub offers attachment upload through its API, or the evidence branch becomes a maintenance burden.
