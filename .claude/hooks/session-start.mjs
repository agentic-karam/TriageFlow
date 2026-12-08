#!/usr/bin/env node
// SessionStart: say what is not set up, and make the owner the commit author in a bot session (spec §15.3).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @returns {{messages: string[], author?: {name: string, email: string}}} */
export function plan({ hasLocalSettings, gitEmail, authorEmail, ownerFile }) {
  const messages = [];

  if (!hasLocalSettings) messages.push("Shared memory is not set up for this checkout: run `make setup`.");

  const bot = /\[bot\]@|noreply@anthropic\.com|^claude@/i.test(gitEmail ?? "");

  if (!bot || authorEmail) return { messages };

  // .claude/owner holds one line: Name <email>
  const [, name, email] = /^\s*(.+?)\s*<([^>]+)>\s*$/m.exec(ownerFile ?? "") ?? [];

  if (!name || !email) return { messages: [...messages, "The git identity is a bot and .claude/owner has no name and email: do not commit until the owner is set as author."] };

  return { messages: [...messages, `Commit author set to the owner (${name}); you are a co-author only.`], author: { name, email } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const root = fileURLToPath(new URL("../..", import.meta.url));
    const git = (...args) => {
      try {
        return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();
      } catch {
        return "";
      }
    };
    const owner = `${root}.claude/owner`;
    const result = plan({
      hasLocalSettings: existsSync(`${root}.claude/settings.local.json`),
      gitEmail: git("config", "user.email"),
      authorEmail: git("config", "author.email"),
      ownerFile: existsSync(owner) ? readFileSync(owner, "utf8") : "",
    });

    if (result.author) {
      git("config", "author.name", result.author.name);
      git("config", "author.email", result.author.email);
    }

    for (const message of result.messages) console.log(message);
  } catch {}
}
