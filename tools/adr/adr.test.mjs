import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkAdrs, missingAdrReference, newAdr } from "./adr.mjs";

function repo(files) {
  const dir = mkdtempSync(join(tmpdir(), "adr-"));

  mkdirSync(join(dir, "docs/adr"), { recursive: true });

  for (const [name, body] of Object.entries(files)) writeFileSync(join(dir, "docs/adr", name), body);

  return dir;
}

const adr = (n, status = "Accepted") => `# ADR-${n}: Title\n\n- **Status:** ${status}\n`;
const index = (...rows) =>
  `| ADR | Title | Status |\n|---|---|---|\n${rows.map(([n, file, s]) => `| [${n}](${file}) | Title | ${s} |`).join("\n")}\n`;
const good = {
  "0000-template.md": "# ADR-NNNN: Title\n\n- **Status:** Proposed\n- **Date:** YYYY-MM-DD\n",
  "0001-first.md": adr("0001"),
  "README.md": index(["0001", "0001-first.md", "Accepted"]),
};

test("a consistent set passes", () => {
  assert.deepEqual(checkAdrs(repo(good)), []);
});

test("a gap in numbering, a missing index row, and a status mismatch are each reported", () => {
  assert.match(checkAdrs(repo({ ...good, "0003-third.md": adr("0003") })).join("\n"), /0002 is missing/);
  assert.match(checkAdrs(repo({ ...good, "README.md": index() })).join("\n"), /0001-first\.md is not in the index/);

  const mismatch = { ...good, "README.md": index(["0001", "0001-first.md", "Proposed"]) };

  assert.match(checkAdrs(repo(mismatch)).join("\n"), /index says Proposed, the file says Accepted/);
});

test("an unknown status and a heading with the wrong number are reported", () => {
  assert.match(checkAdrs(repo({ ...good, "0001-first.md": adr("0001", "Done") })).join("\n"), /unknown status "Done"/);
  assert.match(
    checkAdrs(repo({ ...good, "0001-first.md": adr("0007") })).join("\n"),
    /heading must start "# ADR-0001:"/,
  );
});

test("new creates the next number from the template and adds the index row", () => {
  const dir = repo(good);
  const file = newAdr(dir, "Use Redis Streams for batching", "2026-12-07");

  assert.equal(file, "0002-use-redis-streams-for-batching.md");

  const body = readFileSync(join(dir, "docs/adr", file), "utf8");

  assert.match(body, /^# ADR-0002: Use Redis Streams for batching\n/);
  assert.match(body, /\*\*Date:\*\* 2026-12-07/);
  assert.deepEqual(checkAdrs(dir), []);
});

test("a protected path needs a reference to an ADR that exists", () => {
  const dir = repo(good);
  const changed = ["packages/policy/src/matrix/matrix.ts", "README.md"];

  assert.match(missingAdrReference(dir, changed, "tidy up"), /packages\/policy/);
  assert.match(missingAdrReference(dir, changed, "see ADR-0042"), /ADR-0042 does not exist/);
  assert.equal(missingAdrReference(dir, changed, "per ADR-0001"), undefined);
  assert.equal(missingAdrReference(dir, ["README.md"], "tidy up"), undefined);
  assert.equal(missingAdrReference(dir, ["docs/adr/0001-first.md", "packages/db/src/schema/x/x.ts"], ""), undefined);
});
