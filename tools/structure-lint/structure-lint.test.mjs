import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { lintRoot } from "./structure-lint.mjs";

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "structure-lint-"));

  for (const f of files) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), "");
  }

  return root;
}

const rules = (v) => v.map((x) => x.rule).sort();

test("a conforming app passes", () => {
  const root = tree([
    "src/main.ts",
    "src/features/comments/index.ts",
    "src/features/comments/domain/comment/comment.ts",
    "src/features/comments/domain/comment/comment.test.ts",
    "src/platform/db/db.ts",
  ]);

  assert.deepEqual(lintRoot(root, "app"), []);
});

test("src root allows only the entry point, features, platform, shared", () => {
  const root = tree(["src/main.ts", "src/helpers.ts", "src/services/x/x.ts"]);

  assert.deepEqual(rules(lintRoot(root, "app")), ["src-root", "src-root"]);
});

test("dumping-ground folder names are banned at any depth", () => {
  const root = tree(["src/main.ts", "src/features/comments/index.ts", "src/features/comments/utils/a/a.ts"]);

  assert.deepEqual(rules(lintRoot(root, "app")), ["banned-folder"]);
});

test("a feature root holds only its public door", () => {
  const root = tree(["src/main.ts", "src/features/comments/index.ts", "src/features/comments/loose.ts"]);

  assert.deepEqual(rules(lintRoot(root, "app")), ["feature-root"]);
});

test("a feature without a public door is reported", () => {
  const root = tree(["src/main.ts", "src/features/comments/domain/comment/comment.ts"]);

  assert.deepEqual(rules(lintRoot(root, "app")), ["feature-door"]);
});

test("more than 8 source files in a folder is reported; tests do not count", () => {
  const many = Array.from({ length: 9 }, (_, i) => `src/features/a/domain/big/f${i}.ts`);
  const root = tree(["src/main.ts", "src/features/a/index.ts", ...many, "src/features/a/domain/big/f0.test.ts"]);

  assert.deepEqual(rules(lintRoot(root, "app")), ["folder-size"]);
});

test("a package's src root holds only index.ts and folders", () => {
  const ok = tree(["src/index.ts", "src/comment/comment.ts"]);

  assert.deepEqual(lintRoot(ok, "package"), []);

  const bad = tree(["src/index.ts", "src/comment.ts"]);

  assert.deepEqual(rules(lintRoot(bad, "package")), ["src-root"]);
});
