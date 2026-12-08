#!/usr/bin/env node
// ADR tooling (spec §16.5). Usage: adr.mjs check | list | new "<title>" | protected <base>..<head> [--text-file <path>]
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const STATUS = /^- \*\*Status:\*\* (.+)$/m;
const KNOWN = /^(Proposed|Accepted|Deprecated|Superseded by \d{4})$/;
// Paths that change only with an ADR reference (CLAUDE.md rule 11, spec §16.5).
const PROTECTED = [
  "packages/contracts/",
  "packages/policy/",
  "packages/db/src/schema/",
  "packages/db/migrations/",
  "apps/worker-ts/src/features/",
  "infra/terraform/",
  ".github/workflows/deploy",
  ".claude/settings.json",
  ".claude/rules/",
];

const adrDir = (root) => join(root, "docs/adr");
const adrFiles = (root) =>
  readdirSync(adrDir(root))
    .filter((f) => /^\d{4}-.+\.md$/.test(f) && !f.startsWith("0000-"))
    .sort();

/** @returns {string[]} problems with numbering, headings, statuses, and the index */
export function checkAdrs(root) {
  const problems = [];
  const index = readFileSync(join(adrDir(root), "README.md"), "utf8");

  adrFiles(root).forEach((file, i) => {
    const number = file.slice(0, 4);
    const expected = String(i + 1).padStart(4, "0");

    if (number !== expected && !problems.some((p) => p.includes("is missing")))
      problems.push(`ADR ${expected} is missing: numbers must be contiguous (found ${file})`);

    const body = readFileSync(join(adrDir(root), file), "utf8");

    if (!body.startsWith(`# ADR-${number}:`)) problems.push(`${file}: heading must start "# ADR-${number}:"`);

    const status = STATUS.exec(body)?.[1];

    if (!status || !KNOWN.test(status)) problems.push(`${file}: unknown status "${status ?? "none"}"`);

    const row = index.split("\n").find((line) => line.includes(`](${file})`));

    if (!row) problems.push(`${file} is not in the index (docs/adr/README.md)`);
    else if (status && row.split("|").at(-2)?.trim() !== status)
      problems.push(`${file}: index says ${row.split("|").at(-2)?.trim()}, the file says ${status}`);
  });

  return problems;
}

/** Creates the next ADR from the template and adds its index row. @returns {string} the new file name */
export function newAdr(root, title, date) {
  const number = String(adrFiles(root).length + 1).padStart(4, "0");
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const file = `${number}-${slug}.md`;
  const template = readFileSync(join(adrDir(root), "0000-template.md"), "utf8");
  const body = template.replace(/^# ADR-NNNN: .*$/m, `# ADR-${number}: ${title}`).replace("YYYY-MM-DD", date);

  writeFileSync(join(adrDir(root), file), body);

  const indexPath = join(adrDir(root), "README.md");
  const lines = readFileSync(indexPath, "utf8").split("\n");
  const last = lines.findLastIndex((line) => /^\| \[\d{4}\]\(/.test(line));

  lines.splice(last + 1, 0, `| [${number}](${file}) | ${title} | Proposed |`);
  writeFileSync(indexPath, lines.join("\n"));

  return file;
}

/** @returns {string | undefined} why the change is not allowed, or undefined when it is */
export function missingAdrReference(root, changedFiles, text) {
  const touched = changedFiles.filter((f) => PROTECTED.some((p) => f.startsWith(p)));

  if (touched.length === 0) return undefined;
  if (changedFiles.some((f) => /^docs\/adr\/\d{4}-/.test(f))) return undefined; // the change carries its own ADR

  const known = new Set(adrFiles(root).map((f) => f.slice(0, 4)));
  const cited = [...text.matchAll(/ADR-(\d{4})/g)].map((m) => m[1]);
  const unknown = cited.find((n) => !known.has(n));

  if (unknown) return `ADR-${unknown} does not exist`;
  if (cited.length === 0)
    return `protected paths changed without an ADR reference: ${touched.slice(0, 5).join(", ")}. Cite the governing ADR-NNNN in the pull request, or add one.`;

  return undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const [command, arg, flag, textFile] = process.argv.slice(2);

  if (command === "new") {
    console.log(`docs/adr/${newAdr(root, arg, new Date().toISOString().slice(0, 10))}`);
  } else if (command === "list") {
    for (const f of adrFiles(root))
      console.log(
        `${f.slice(0, 4)}  ${STATUS.exec(readFileSync(join(adrDir(root), f), "utf8"))?.[1]}  ${f.slice(5, -3)}`,
      );
  } else if (command === "check") {
    const problems = checkAdrs(root);

    for (const p of problems) console.error(`adr: ${p}`);

    if (problems.length) process.exit(1);

    console.log(`adr: ${adrFiles(root).length} records consistent`);
  } else if (command === "protected") {
    const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
    const text = git("log", "--format=%B", arg) + (flag === "--text-file" ? readFileSync(textFile, "utf8") : "");
    const problem = missingAdrReference(
      root,
      git("diff", "--name-only", arg.replace("..", "...")).split("\n").filter(Boolean),
      text,
    );

    if (problem) {
      console.error(`adr: ${problem}`);
      process.exit(1);
    }

    console.log("adr: protected paths are covered");
  } else {
    console.error('usage: adr.mjs check | list | new "<title>" | protected <base>..<head> [--text-file <path>]');
    process.exit(2);
  }
}
