#!/usr/bin/env node
// PreToolUse (Read, Edit, Write, Bash): secrets are not an agent's to handle (ADR-0016).
import { fileURLToPath } from "node:url";
import { runHook } from "./run-hook.mjs";

const SECRET_FILE = /(^|[\s/'"=])(\.env(\.(?!example\b)[\w.-]+)?|[\w.-]*credentials[\w.-]*\.json|[\w.-]+\.(pem|p12|key)|id_(rsa|ed25519)|\.npmrc|\.netrc)(?=$|[\s'"])/;
const SECRET_STORE = /\bgcloud\s+secrets\s+versions\s+access\b|\bsecurity\s+find-generic-password\b|(^|[;&|]\s*)(printenv|env)\s*($|[|>;&])|\bprintenv\s+\w|\becho\s+["']?\$\{?\w*(SECRET|TOKEN|KEY|PASSWORD)\w*/i;
const SECRET_VALUE = /\b(sk|pk|ghp|gho|xox[abp])[-_][\w-]{20,}|\bAKIA[0-9A-Z]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const HELP = "Give the owner the exact command to run instead, and wait (CLAUDE.md rule 7).";

export function decide({ tool_name, tool_input = {} }) {
  const path = tool_input.file_path ?? "";

  if (["Read", "Edit", "Write"].includes(tool_name) && SECRET_FILE.test(path)) return `${path} is an env file or credential store. ${HELP}`;
  if (tool_name === "Bash") {
    const command = tool_input.command ?? "";

    if (SECRET_FILE.test(command)) return `This command touches an env file or credential store. ${HELP}`;
    if (SECRET_STORE.test(command)) return `This command would print a secret into the conversation. ${HELP}`;
  }

  const written = `${tool_input.content ?? ""}${tool_input.new_string ?? ""}`;

  if (SECRET_VALUE.test(written)) return "This content contains something shaped like a credential. Secrets do not go in files (ADR-0016).";

  return undefined;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await runHook(decide);
