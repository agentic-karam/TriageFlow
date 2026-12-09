# Verification debt

Everything that was built but not proven for real, or that could not be built because something was missing. One row per item, each with a task. It exists so that "done" in a pull request is never read as "verified" when it was not.

**Rules (CLAUDE.md, Proof section)**

- When a pull request says something was not run, not confirmed, or left out because of a blocker, it adds or updates a row here in the same change, and a matching task is created.
- A row is removed only by the pull request that carries the evidence closing it, or by the owner.
- An item is never closed because it is old.

| Id | What is unverified or blocked | State | Why | From | Task |
|---|---|---|---|---|---|
| V01 | Local stack under Docker: `make dev`, `make doctor` | Not run | Docker has no daemon in the cloud session | #5 | [task](https://app.notion.com/p/4318b9cfdf44814b8b09fe46ca5c21e4) |
| V02 | Harness hooks and slash commands in a real Claude Code session | Partly seen | Hooks tested as processes only; agents and rules have been seen loading | #17 | [task](https://app.notion.com/p/4318b9cfdf44819ba813c583baf91cf1) |
| V03 | Meta webhook and Graph shapes against a real delivery | Docs only | No Meta app or test account; some docs were stored copies | #15 #16 #19 | [task](https://app.notion.com/p/4318b9cfdf4481bba396db98a21fc1d3) |
| V04 | Renovate app, branch protection, stale branches, GitGuardian incident | Owner only | Repository settings cannot be changed by an agent | #7 #8 #17 | [task](https://app.notion.com/p/4318b9cfdf44817abc33d63f33233212) |
| V05 | Screen-reader, 200% zoom and cross-browser pass | Not done | A session cannot run VoiceOver or NVDA | #24 #25 | [task](https://app.notion.com/p/4318b9cfdf448141bff5c39e1758f285) |
| V06 | Library usage written from memory, against official docs | Not done | Rule 15 was not fully followed for TanStack Query, Zustand, Tailwind directives, parts of scikit-learn | #24 #25 #26 | [task](https://app.notion.com/p/4318b9cfdf4481cdbbc3c81c9e86e81b) |
| V07 | Real datasets and real classifier results | Blocked | Dataset hosts are not reachable; only an invented smoke set has been used | #26 | [task](https://app.notion.com/p/4318b9cfdf4481d2a906ccba2fdb90f8) |
| V08 | Comment pipeline as a Temporal workflow, signals, replay tests | Blocked | No Temporal server can be downloaded or run | #23 | [task](https://app.notion.com/p/4318b9cfdf44815b8665d2b38288486a) |
| V09 | Claude tier: adjudication, reply generation, prompt evaluation. The prompts in `packages/prompts` (`adjudicate@1`, `reply@1`) have never been sent to a model; `make prompt-eval` does not exist | Blocked | No API key, and secrets are not an agent's to handle | #23 | [task](https://app.notion.com/p/4318b9cfdf448151b025eda0130d343a) |
| V10 | Spam rules, injection detector and identity list measured on real comments | Unmeasured | Needs the benchmark and the red-team corpus | #10 #14 #27 | [task](https://app.notion.com/p/4318b9cfdf4481e7b483fd4a3c640ed2) |
| V11 | `packages/ui`, `packages/meta-client` and `packages/prompts` in the structure check | Blocked | The config is a protected harness path | #24 | [task](https://app.notion.com/p/4318b9cfdf4481b0adf3ed8536f66c40) |
| V12 | Independent review of merged pull requests | Not done | No reviewer other than the author has looked at any of them | all | [task](https://app.notion.com/p/4318b9cfdf448103a78cc6ab660a2b0f) |
| V13 | Dashboard on real data with sign-in | Blocked | Needs OAuth credentials; read endpoints must not exist before sign-in | #25 | [task](https://app.notion.com/p/4318b9cfdf4481baa402dfc6387c65ab) |
| V14 | Choices made on the owner's behalf | To confirm | Listed in each pull request's Decisions section | several | [task](https://app.notion.com/p/4318b9cfdf448170bc27c5d0ec39b2f0) |
| V15 | `hono` 5, `next` caret range, Node LTS, one audit advisory, Python freshness | Open | Releases were inside the 24-hour window when added | #3 #8 | [task](https://app.notion.com/p/4318b9cfdf4481878944c62834a0eb20) |
| V16 | Accessibility and keyboard checks in CI | Blocked | Workflows are protected; Playwright is not yet a dependency | #24 #25 | [task](https://app.notion.com/p/4318b9cfdf4481249d87ff854a184a25) |
| V17 | Remaining harness hooks and commands | Blocked | Hooks and `settings.json` are protected | #17 | [task](https://app.notion.com/p/4318b9cfdf4481bab40ef27a15e6b225) |
| V18 | Reply limit and LLM budget: hourly counter instead of the spec's token bucket, calls instead of spend, no default values, ten-minute duplicate window; activities not yet on a Temporal worker | To confirm | Spec was silent on values; spend needs V09; worker needs V08 | #31 | [task](https://app.notion.com/p/4318b9cfdf44818b854dc8e9efd84c9f) |
| V19 | Model registry: `model_versions` has a reader and no writer; the shape of `thresholds_json` is fixed by the reader; thresholds can disagree with the model the ML worker loaded | Not done | Registration and promotion (spec §9) are unbuilt | #33 | [task](https://app.notion.com/p/4318b9cfdf4481228b36cf4bc5904ca9) |
| V20 | Decided but not stored: the keyword rule that answered, rule `sent_count`/`match_count` (so message variants never rotate), safety flags, the `replies` row, `usage_daily`; cost is always zero; `policy_version` is a worker setting | Not done | Several need a schema change and its decision record; cost needs V09 | #35 | [task](https://app.notion.com/p/4318b9cfdf4481309526c9ab1a476097) |

**States:** *Not run*, *Not done*, *Unmeasured*, *Docs only*, *Partly seen*: the work exists and a specific proof is missing. *Blocked*: the work cannot proceed without something named. *Owner only*: needs a person with rights an agent does not have. *To confirm*: a decision was made to keep moving and needs the owner's yes or no.
