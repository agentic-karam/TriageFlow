import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { checkBody } from "./pr-body-check.mjs";

const body = (over = {}) => {
  const sections = {
    Why: "Ticket 12.",
    Solution: "A pure function.",
    Decisions:
      "| Decision | Chosen | Rejected, and why |\n|---|---|---|\n| Where rules live | Worker feature | A package: only the worker uses it |",
    "How it works": "Start at rules-tier.ts.",
    Evidence:
      "- Screenshot and recording: ![recording](https://example.test/r.gif)\n- Documentation consulted: Temporal TypeScript SDK docs, v1.20, read 2026-12-07\n- P2 Unit: 24 pass",
    Review: "Not independently reviewed.",
    Risk: "Low.",
    ...over,
  };

  return Object.entries(sections)
    .map(([name, text]) => `## ${name}\n\n${text}\n`)
    .join("\n");
};

test("a complete description passes", () => {
  assert.deepEqual(checkBody(body()), []);
});

test("a missing or empty section is reported; a section holding only the template comment counts as empty", () => {
  assert.match(
    checkBody(body({ Risk: undefined }).replace("## Risk\n\nundefined\n", "")).join(),
    /Risk section is missing/,
  );
  assert.match(checkBody(body({ Solution: "<!-- the approach -->" })).join(), /Solution section is empty/);
});

test("Decisions needs at least one decision with what was rejected and why, or an explicit None with a reason", () => {
  assert.match(checkBody(body({ Decisions: "We just built it." })).join(), /Decisions/);
  assert.match(
    checkBody(body({ Decisions: "| Decision | Chosen | Rejected, and why |\n|---|---|---|" })).join(),
    /Decisions/,
  );
  assert.match(
    checkBody(
      body({ Decisions: "| Decision | Chosen | Rejected, and why |\n|---|---|---|\n| Storage | Redis | |" }),
    ).join(),
    /rejected option and the reason/,
  );
  assert.match(checkBody(body({ Decisions: "None" })).join(), /Decisions/);
  assert.deepEqual(checkBody(body({ Decisions: "None: a one-line typo fix with no alternatives." })), []);
});

test("Evidence needs a screenshot and recording, or says why it is not owed", () => {
  const docs = "- Documentation consulted: not owed: no external interface";

  assert.match(checkBody(body({ Evidence: `${docs}\n- P2 Unit: 24 pass` })).join(), /screenshot and a recording/);
  assert.deepEqual(
    checkBody(body({ Evidence: `${docs}\n- Screenshot and recording: not owed: documentation only` })),
    [],
  );
});

test("Evidence needs a line saying which official documentation was read, or why none was owed", () => {
  const media = "- Screenshot and recording: ![recording](https://example.test/r.gif)";

  assert.match(checkBody(body({ Evidence: `${media}\n- P2 Unit: 24 pass` })).join(), /Documentation consulted/);
  assert.match(checkBody(body({ Evidence: `${media}\n- Documentation consulted:` })).join(), /Documentation consulted/);
  assert.deepEqual(
    checkBody(
      body({ Evidence: `${media}\n- Documentation consulted (ADR-0027): Meta webhooks guide, read 2026-12-07` }),
    ),
    [],
  );
});

test("the repository's own template names every required section", () => {
  const template = readFileSync(new URL("../../.github/pull_request_template.md", import.meta.url), "utf8");

  assert.deepEqual(
    checkBody(template).filter((p) => p.includes("missing")),
    [],
  );
});
