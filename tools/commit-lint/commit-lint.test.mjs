import assert from "node:assert/strict";
import { test } from "node:test";
import { lintCommit } from "./commit-lint.mjs";

const ok = {
  subject: "feat: add the rules tier",
  authorEmail: "68271221+agentic-karam@users.noreply.github.com",
  body: "",
};

test("a conventional subject from a person passes", () => {
  assert.deepEqual(lintCommit(ok), []);
  assert.deepEqual(lintCommit({ ...ok, subject: "fix(api)!: reject unsigned webhooks" }), []);
  assert.deepEqual(lintCommit({ ...ok, subject: "style: add empty lines between statements" }), []);
});

test("merge and revert commits made by git are allowed", () => {
  assert.deepEqual(lintCommit({ ...ok, subject: "Merge pull request #5 from agentic-karam/feat/local-stack" }), []);
  assert.deepEqual(lintCommit({ ...ok, subject: 'Revert "feat: add the rules tier"' }), []);
});

test("a subject without a known type, or one that is too long, fails", () => {
  assert.equal(lintCommit({ ...ok, subject: "added stuff" }).length, 1);
  assert.equal(lintCommit({ ...ok, subject: "feature: add the rules tier" }).length, 1);
  assert.equal(lintCommit({ ...ok, subject: `feat: ${"x".repeat(100)}` }).length, 1);
});

test("an agent or bot may be a co-author but never the author", () => {
  for (const authorEmail of ["noreply@anthropic.com", "41898282+github-actions[bot]@users.noreply.github.com"]) {
    assert.match(lintCommit({ ...ok, authorEmail })[0], /author/);
  }

  assert.deepEqual(lintCommit({ ...ok, body: "Co-Authored-By: Claude <noreply@anthropic.com>" }), []);
});
