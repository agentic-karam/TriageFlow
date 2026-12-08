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
- Before using a library or framework API, read its official documentation for the installed version; the package's own docs and types in `node_modules` come first (ADR-0027).
- Separate statements of different kinds with one empty line; keep runs of the same kind together (ADR-0028). `pnpm format` fixes it.
