#!/usr/bin/env node
// ADR-0023: fail when a direct dependency is more than 7 days behind its latest stable release without a dated exception.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const GRACE_DAYS = 7;
const MAX_EXCEPTION_DAYS = 30;
const days = (from, to) => Math.floor((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** @returns {string[]} problems, empty when everything is fresh or excused */
export function evaluate({ outdated, publishedAt, exceptions, today }) {
  const problems = [];
  const excused = new Map(exceptions.map((e) => [e.name, e]));

  for (const { name, current, latest } of outdated) {
    const behind = days(publishedAt[name], today);

    if (behind <= GRACE_DAYS || excused.has(name)) continue;

    problems.push(`${name} ${current} is ${behind} days behind ${latest}: update it, or add a dated exception`);
  }

  const stale = new Set(outdated.map((o) => o.name));

  for (const e of exceptions) {
    if (!e.reason || !e.owner) problems.push(`exception for ${e.name} needs a reason and an owner`);
    if (!stale.has(e.name)) problems.push(`${e.name} is up to date: remove its exception`);
    else if (days(today, e.reviewBy) < 0)
      problems.push(`exception for ${e.name} is past its review date (${e.reviewBy})`);
    else if (days(today, e.reviewBy) > MAX_EXCEPTION_DAYS)
      problems.push(`exception for ${e.name} is reviewed more than ${MAX_EXCEPTION_DAYS} days out`);
  }

  return problems;
}

const STABLE = /^\d+\.\d+\.\d+$/;
const newer = (a, b) => a.localeCompare(b, undefined, { numeric: true }) > 0;

function run(command, args) {
  try {
    return execFileSync(command, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch (e) {
    return e.stdout ?? ""; // `pnpm outdated` exits 1 when anything is outdated
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = new URL("../../dependency-exceptions.json", import.meta.url);
  const exceptions = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : [];
  const outdated = [];
  const publishedAt = {};

  for (const [name, { current }] of Object.entries(
    JSON.parse(run("pnpm", ["outdated", "-r", "--format", "json"]) || "{}"),
  )) {
    // pnpm's "latest" can be a pre-release; ADR-0023 counts stable releases only, so ask the registry.
    const times = JSON.parse(run("npm", ["view", name, "time", "--json"]));
    const latest = Object.keys(times)
      .filter((v) => STABLE.test(v) && newer(v, current))
      .sort((a, b) => (newer(a, b) ? 1 : -1))
      .at(-1);

    if (!latest) continue;

    outdated.push({ name, current, latest });
    publishedAt[name] = times[latest];
  }
  for (const o of outdated)
    console.log(`behind: ${o.name} ${o.current} -> ${o.latest} (published ${publishedAt[o.name].slice(0, 10)})`);

  const problems = evaluate({ outdated, publishedAt, exceptions, today: new Date().toISOString() });

  for (const p of problems) console.error(`deps-fresh: ${p}`);

  if (problems.length) process.exit(1);

  console.log(
    `deps-fresh: ok (${outdated.length} within the ${GRACE_DAYS}-day window, ${exceptions.length} exceptions)`,
  );
}
