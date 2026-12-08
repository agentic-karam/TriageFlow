#!/usr/bin/env node
// Every pull request explains itself (spec §16.8, §16.11, ADR-0024, ADR-0026, ADR-0027). Usage: pr-body-check.mjs <file with the body>
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SECTIONS = ["Why", "Solution", "Decisions", "How it works", "Evidence", "Review", "Risk"];

function section(body, name) {
  const match = new RegExp(`^## ${name}[ \\t]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(body);

  return match ? match[1].replace(/<!--[\s\S]*?-->/g, "").trim() : undefined;
}

/** @returns {string[]} problems, empty when the description is complete */
export function checkBody(body) {
  const problems = [];

  for (const name of SECTIONS) {
    const text = section(body, name);

    if (text === undefined) problems.push(`${name} section is missing`);
    else if (text === "") problems.push(`${name} section is empty`);
  }

  const decisions = section(body, "Decisions");

  if (decisions) {
    const rows = decisions
      .split("\n")
      .filter((line) => line.startsWith("|") && !/^\|\s*-/.test(line))
      .slice(1);
    const none = /^None:\s*\S/m.test(decisions);

    if (rows.length === 0 && !none)
      problems.push(
        'Decisions needs at least one row (decision, what was chosen, what was rejected and why), or "None: <reason>"',
      );

    for (const row of rows) {
      const cells = row
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());

      if (cells.length < 3 || cells.some((cell) => cell === ""))
        problems.push(`Decisions row "${cells[0] ?? row}" must name the rejected option and the reason it lost`);
    }
  }

  const evidence = section(body, "Evidence");

  if (evidence) {
    const lines = evidence.split("\n");
    const hasMedia = /!\[[^\]]*\]\([^)]+\)/.test(evidence);
    const mediaNotOwed = lines.some((line) => /screenshot|recording/i.test(line) && /not owed:\s*\S/i.test(line));

    if (!hasMedia && !mediaNotOwed)
      problems.push(
        'Evidence needs a screenshot and a recording of the feature, or "not owed: <reason>" on that line (ADR-0024)',
      );
    if (!lines.some((line) => /Documentation consulted[^:]*:\s*\S/i.test(line)))
      problems.push(
        'Evidence needs a "Documentation consulted:" line naming the official docs read and their version, or "not owed: <reason>" (ADR-0027)',
      );
  }

  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkBody(readFileSync(process.argv[2], "utf8"));

  for (const p of problems) console.error(`pr-body: ${p}`);

  if (problems.length) process.exit(1);

  console.log("pr-body: every section is present and filled in");
}
