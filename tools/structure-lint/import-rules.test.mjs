import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { lintImports } from "./import-rules.mjs";

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "import-rules-"));

  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }

  return root;
}

const rules = (root) => lintImports(root).map((v) => v.rule);

test("a clean feature passes, including type imports and the public door", () => {
  const root = tree({
    "src/main.ts": 'import { a } from "./features/a/index.js";',
    "src/features/a/index.ts": 'export { a } from "./interface/http/a.js";',
    "src/features/a/interface/http/a.ts": 'import { use } from "../../application/use/use.js";\nexport const a = use;',
    "src/features/a/application/use/use.ts":
      'import type { D } from "../../domain/d/d.js";\nimport { z } from "zod";\nexport const use = 1;',
    "src/features/a/domain/d/d.ts": "export type D = 1;",
  });

  assert.deepEqual(lintImports(root), []);
});

test("domain may not import application", () => {
  const root = tree({
    "src/features/a/domain/d/d.ts": 'import { use } from "../../application/use/use.js";',
    "src/features/a/application/use/use.ts": "export const use = 1;",
  });

  assert.deepEqual(rules(root), ["layer-direction"]);
});

test("application may not import interface, including dynamic imports", () => {
  const root = tree({
    "src/features/a/application/use/use.ts": 'const m = await import("../../interface/http/a.js");',
    "src/features/a/interface/http/a.ts": "export const a = 1;",
  });

  assert.deepEqual(rules(root), ["layer-direction"]);
});

test("domain may not import platform", () => {
  const root = tree({
    "src/features/a/domain/d/d.ts": 'import { db } from "../../../../platform/db/db.js";',
    "src/platform/db/db.ts": "export const db = 1;",
  });

  assert.deepEqual(rules(root), ["layer-direction"]);
});

test("another feature is imported only through its index.ts", () => {
  const root = tree({
    "src/features/a/application/use/use.ts": 'import { b } from "../../../b/domain/b/b.js";',
    "src/features/b/index.ts": "export {};",
    "src/features/b/domain/b/b.ts": "export const b = 1;",
    "src/main.ts": 'export * from "./features/b/domain/b/b.js";',
  });

  assert.deepEqual(rules(root), ["feature-door", "feature-door"]);
});

test("platform may not import features; shared imports nothing above it", () => {
  const root = tree({
    "src/platform/db/db.ts": 'import "../../features/a/index.js";',
    "src/shared/id/id.ts": 'import { db } from "../../platform/db/db.js";',
    "src/features/a/index.ts": "export {};",
  });

  assert.deepEqual(rules(root).sort(), ["platform-direction", "shared-direction"]);
});

test("an import cycle is reported once", () => {
  const root = tree({
    "src/shared/a/a.ts": 'import { b } from "../b/b.js";\nexport const a = 1;',
    "src/shared/b/b.ts": 'import { a } from "../a/a.js";\nexport const b = 1;',
  });

  assert.deepEqual(rules(root), ["cycle"]);
});

test("imports inside comments are ignored", () => {
  const root = tree({
    "src/shared/id/id.ts": '// import { db } from "../../platform/db/db.js";\nexport const id = 1;',
    "src/platform/db/db.ts": "export const db = 1;",
  });

  assert.deepEqual(lintImports(root), []);
});
