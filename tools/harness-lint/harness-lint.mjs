#!/usr/bin/env node
// Lint over .claude/ (ADR-0015): agents declare a model, tools and existing skills; rules are path-scoped;
// every hook settings.json calls exists; the deny list still covers the harness; CLAUDE.md stays under 200 lines.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const MUST_DENY = [".claude/settings.json", ".claude/hooks"];
const files = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".md")) : []);
const frontMatter = (text) => (text.startsWith("---\n") ? text.slice(4, text.indexOf("\n---", 4)) : "");
const field = (fm, name) => new RegExp(`^${name}:\\s*(.+)$`, "m").exec(fm)?.[1];

/** @returns {string[]} problems */
export function lintHarness(root) {
  const problems = [];
  const claude = join(root, ".claude");

  for (const file of files(join(claude, "agents"))) {
    const fm = frontMatter(readFileSync(join(claude, "agents", file), "utf8"));

    for (const name of ["name", "description", "model", "tools"])
      if (!field(fm, name)) problems.push(`agents/${file}: missing ${name}`);
    for (const skill of (field(fm, "skills") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean))
      if (!existsSync(join(claude, "skills", skill, "SKILL.md")))
        problems.push(`agents/${file}: skill "${skill}" does not exist`);
  }
  for (const file of files(join(claude, "rules")))
    if (!/^paths:\s*\n\s+- /m.test(frontMatter(readFileSync(join(claude, "rules", file), "utf8"))))
      problems.push(`rules/${file}: missing paths`);

  const settingsText = readFileSync(join(claude, "settings.json"), "utf8");

  for (const [, hook] of settingsText.matchAll(/\.claude\/hooks\/([\w.-]+)/g))
    if (!existsSync(join(claude, "hooks", hook))) problems.push(`settings.json: hook ${hook} does not exist`);

  const deny = JSON.parse(settingsText).permissions?.deny ?? [];

  for (const path of MUST_DENY)
    if (!deny.some((rule) => rule.startsWith(`Edit(./${path}`)))
      problems.push(`settings.json: the deny list no longer covers ${path}`);

  if (!existsSync(join(claude, "hooks", "hooks.test.mjs"))) problems.push("hooks: hooks.test.mjs is missing");

  const lines = readFileSync(join(root, "CLAUDE.md"), "utf8").split("\n").length - 1;

  if (lines > 200) problems.push(`CLAUDE.md has ${lines} lines; the limit is 200`);

  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = lintHarness(fileURLToPath(new URL("../..", import.meta.url)));

  for (const p of problems) console.error(`harness: ${p}`);

  if (problems.length) process.exit(1);

  console.log("harness: agents, rules, hooks, deny list and CLAUDE.md are consistent");
}
