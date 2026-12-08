# Runbook: a secret has leaked

Use this when a secret may have been exposed: committed, pasted into a chat or ticket, printed in a log or CI output, or read into an agent session.

Treat "may have" as "has". Do not wait to confirm.

1. **Revoke or disable it now.** Disable the Secret Manager version; revoke the key at its provider (Meta app secret, Claude API key, database password). For a Meta page token, invalidate it and mark the account as needing reconnection.
2. **Rotate.** Create the new value, add it as a new version, move the alias, and confirm each service picks it up and is healthy.
3. **Find the window.** When was it first exposed, where, and who or what could read it? Check provider audit logs and Cloud Audit Logs for use during that window.
4. **Contain what it could reach.** Review actions taken with the credential. For Meta tokens, review replies and hides posted in the window.
5. **Remove the exposure.** Delete the message or log line; for git history, rotate first, then decide whether rewriting history is worth it (the secret is already dead).
6. **Record it.** A short incident note: what leaked, the window, the impact, what stopped it sooner or would have. Add a test or check if one would have caught it; do not add a memory unless nothing stronger fits.
7. **Tell affected creators** if a credential acting on their account was exposed.

Do not paste the leaked value anywhere while doing this, including the incident note.
