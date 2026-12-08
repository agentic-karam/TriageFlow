#!/usr/bin/env node
// PreToolUse (Edit, Write, Bash): the judging layer is changed by a person, not by an agent (ADR-0015).
import { fileURLToPath } from "node:url";
import { runHook } from "./run-hook.mjs";

export const PROTECTED = [
  ".claude/settings.json",
  ".claude/hooks/",
  ".github/CODEOWNERS",
  ".github/workflows/ci.yml",
  ".github/workflows/adr-check.yml",
  ".github/workflows/harness.yml",
  ".github/workflows/eval-gate.yml",
  ".github/workflows/pr-body-check.yml",
  "tools/structure-lint/",
  "ml/eval/gates/",
  "ml/eval/heldout/",
  "ml/eval/injection/",
];
const WRITES = /(^|[;&|]\s*)(sed\s+-i|mv|cp|rm|tee|truncate|chmod|git\s+(checkout|restore|rm|mv))\b|>{1,2}\s*\S/;
const MESSAGE = (path) => `${path} is a protected harness path. If it is wrong, say so in the pull request and let the owner change it.`;

const hit = (text) => PROTECTED.find((p) => text.includes(p));

export function decide({ tool_name, tool_input = {} }) {
  if (tool_name === "Edit" || tool_name === "Write") {
    const path = hit(tool_input.file_path ?? "");

    return path ? MESSAGE(tool_input.file_path) : undefined;
  }
  if (tool_name === "Bash") {
    const command = tool_input.command ?? "";
    const path = hit(command);

    return path && WRITES.test(command) ? MESSAGE(path) : undefined;
  }

  return undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await runHook(decide);
