import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate } from "./deps-fresh.mjs";

const today = "2026-12-20";
const outdated = [{ name: "hono", current: "4.13.23", latest: "5.0.0" }];

test("a release newer than seven days is not yet stale", () => {
  assert.deepEqual(evaluate({ outdated, publishedAt: { hono: "2026-12-15" }, exceptions: [], today }), []);
});

test("a package more than seven days behind fails", () => {
  const [problem] = evaluate({ outdated, publishedAt: { hono: "2026-12-08" }, exceptions: [], today });

  assert.match(problem, /hono 4\.13\.23 is 12 days behind 5\.0\.0/);
});

test("a dated exception with a reason and an owner excuses it", () => {
  const exceptions = [{ name: "hono", reason: "v5 breaks the node adapter", owner: "karam", reviewBy: "2026-12-30" }];

  assert.deepEqual(evaluate({ outdated, publishedAt: { hono: "2026-12-08" }, exceptions, today }), []);
});

test("an exception past its review date, too far out, or incomplete fails", () => {
  const base = { name: "hono", reason: "r", owner: "karam" };
  const run = (exception) =>
    evaluate({ outdated, publishedAt: { hono: "2026-12-08" }, exceptions: [exception], today });

  assert.match(run({ ...base, reviewBy: "2026-12-19" }).join(), /past its review date/);
  assert.match(run({ ...base, reviewBy: "2027-03-01" }).join(), /more than 30 days/);
  assert.match(run({ name: "hono", reviewBy: "2026-12-30" }).join(), /needs a reason and an owner/);
});

test("an exception for a package that is no longer behind must be removed", () => {
  const exceptions = [{ name: "zod", reason: "r", owner: "karam", reviewBy: "2026-12-30" }];

  assert.match(evaluate({ outdated: [], publishedAt: {}, exceptions, today }).join(), /zod is up to date/);
});
