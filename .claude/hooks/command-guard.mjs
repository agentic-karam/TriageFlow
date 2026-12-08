#!/usr/bin/env node
// PreToolUse (Bash): refuse commands that destroy work, skip checks, or touch production.
import { fileURLToPath } from "node:url";
import { runHook } from "./run-hook.mjs";

const RULES = [
  [/\bgit\s+add\s+(-A\b|--all\b|\.(\s|$))/, "Stage files by path. `git add -A` once committed node_modules and build output here."],
  [/--no-verify\b|\bHUSKY=0\b|core\.hooksPath/, "Do not skip or re-point the git hooks. Fix what they report (CLAUDE.md rule 10)."],
  [/\bgit\s+push\b.*(--force\b|-f\b|--force-with-lease\b).*\b(main|master)\b|\bgit\s+push\b.*\b(main|master)\b.*(--force\b|-f\b)/, "Force-pushing main rewrites shared history. Ask the owner."],
  [/\bgit\s+(reset\s+--hard|clean\s+-[a-z]*f|checkout\s+--\s|restore\s+(?!--staged))/, "This discards uncommitted work. Ask the owner, or commit or stash first."],
  [/\brm\s+-[a-z]*r[a-z]*f?[a-z]*\s+(\/|~|\$HOME|\.\.?)(\s|$|\/\s)/, "Refusing a recursive delete of a root, home, or parent directory."],
  [/\bterraform\s+(apply|destroy)\b|\bkubectl\b.*\b(delete|apply)\b|\bgcloud\b.*\b(deploy|delete)\b|\bhelm\s+(upgrade|uninstall)\b/, "Deployments and infrastructure changes go through the pipelines, not a session."],
  [/\b(prod|production)\b.*\b(psql|redis-cli|drizzle-kit|migrate)\b|\b(psql|redis-cli|drizzle-kit)\b.*\b(prod|production)\b/, "No session touches production data."],
];

export function decide({ tool_name, tool_input }) {
  if (tool_name !== "Bash") return undefined;

  const command = tool_input?.command ?? "";

  return RULES.find(([pattern]) => pattern.test(command))?.[1];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await runHook(decide);
