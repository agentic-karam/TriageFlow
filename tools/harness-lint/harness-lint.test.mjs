import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { lintHarness } from "./harness-lint.mjs";

function repo(files) {
  const root = mkdtempSync(join(tmpdir(), "harness-"));

  for (const [path, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), body);
  }

  return root;
}

const agent = "---\nname: a\ndescription: d\nmodel: sonnet\ntools: Read\nskills: ponytail\n---\nbody\n";
const settings = JSON.stringify({
  hooks: { PreToolUse: [{ hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/h.mjs"' }] }] },
  permissions: { deny: ["Edit(./.claude/settings.json)", "Edit(./.claude/hooks/**)"] },
});
const good = {
  ".claude/agents/a.md": agent,
  ".claude/rules/r.md": '---\npaths:\n  - "apps/**"\n---\nrule\n',
  ".claude/skills/ponytail/SKILL.md": "x",
  ".claude/hooks/h.mjs": "",
  ".claude/hooks/hooks.test.mjs": "",
  ".claude/settings.json": settings,
  "CLAUDE.md": "short\n",
};

test("a well-formed harness passes", () => {
  assert.deepEqual(lintHarness(repo(good)), []);
});

test("each kind of fault is reported", () => {
  const problems = (over) => lintHarness(repo({ ...good, ...over })).join("\n");

  assert.match(problems({ ".claude/agents/a.md": agent.replace("model: sonnet\n", "") }), /a\.md: missing model/);
  assert.match(
    problems({ ".claude/agents/a.md": agent.replace("skills: ponytail", "skills: nope") }),
    /skill "nope" does not exist/,
  );
  assert.match(problems({ ".claude/rules/r.md": "rule with no front matter\n" }), /r\.md: missing paths/);
  assert.match(
    problems({ ".claude/settings.json": settings.replace("h.mjs", "gone.mjs") }),
    /gone\.mjs does not exist/,
  );
  assert.match(
    problems({ ".claude/settings.json": settings.replace('"Edit(./.claude/hooks/**)"', '"Edit(./x)"') }),
    /deny list no longer covers \.claude\/hooks/,
  );
  assert.match(problems({ "CLAUDE.md": "line\n".repeat(201) }), /CLAUDE\.md has 201 lines/);
});

test("this repository's harness passes", () => {
  assert.deepEqual(lintHarness(fileURLToPath(new URL("../..", import.meta.url))), []);
});
