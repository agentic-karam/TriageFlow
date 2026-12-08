---
description: Review the current branch with independent reviewers
---

1. Find the base and head commits (`git merge-base origin/main HEAD` and `HEAD`).
2. Run the `ponytail-review` skill on the diff first.
3. Then start each specialist reviewer the diff calls for, each as a separate agent with a fresh context, giving it only the base and head commit: `temporal-reviewer` for worker code, `ml-reviewer` for ml code, `security-reviewer` for webhooks, prompts, reply path, auth or env, `ui-reviewer` for interface code.
4. Do not review your own work and do not summarise the change for the reviewers (ADR-0014).
5. Collect the findings. Answer each one in the pull request's Review section: fixed in which commit, or not fixed and why.

Arguments: $ARGUMENTS
