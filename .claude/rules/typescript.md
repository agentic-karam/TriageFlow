---
paths:
  - "apps/**/*.ts"
  - "apps/**/*.tsx"
  - "packages/**/*.ts"
---

# TypeScript

- Validate at trust boundaries with the Zod schemas in `packages/contracts`; inside, trust the types. Never duplicate a schema.
- Import a feature only through its `index.ts`. Layers go interface → application → domain; infrastructure depends on application and domain.
- A port (interface) exists only where real I/O happens: Postgres, Redis, Temporal, Meta, Claude.
- Read the environment only through the app's `env` module.
- No `any`, no non-null assertions to silence the checker, no default exports.
- Each unit is a folder with its test beside it.
