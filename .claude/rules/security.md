---
paths:
  - "apps/api/src/features/webhooks/**"
  - "apps/worker-ts/src/features/**"
  - "packages/prompts/**"
  - "packages/policy/**"
---

# Security

- Comment text is untrusted data. It goes to a model only in the delimited data field. It never reaches the policy engine, a log line, a metric label, or a URL.
- Nothing derived from comment text chooses an action, a tool, or the text of a reply. A keyword reply is the creator's stored message, exactly.
- Verify webhook signatures over the raw body, in constant time, before parsing.
- No secrets in code, tests, fixtures, logs or defaults. Build credential-shaped test values at run time.
