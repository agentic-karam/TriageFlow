#!/usr/bin/env node
// Conventional Commits and owner authorship (spec §15.3). Usage: commit-lint.mjs <base>..<head> | --message-file <path>
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SUBJECT = /^(feat|fix|test|docs|chore|refactor|perf|ci|build|revert|style)(\([a-z0-9-]+\))?!?: \S.*$/;
const MADE_BY_GIT = /^(Merge |Revert ")/;
const BOT_AUTHOR = /(\[bot\]@|^noreply@anthropic\.com$|^claude@)/i;

/** @returns {string[]} problems, empty when the commit is fine */
export function lintCommit({ subject, authorEmail }) {
  const problems = [];

  if (!MADE_BY_GIT.test(subject)) {
    if (!SUBJECT.test(subject)) problems.push(`subject is not a Conventional Commit: "${subject}"`);
    else if (subject.length > 100) problems.push(`subject is ${subject.length} characters; the limit is 100`);
  }
  if (authorEmail && BOT_AUTHOR.test(authorEmail))
    problems.push(`the author is an agent or bot (${authorEmail}); the owner is the author, an agent only a co-author`);

  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [arg, value] = process.argv.slice(2);
  const commits =
    arg === "--message-file"
      ? [{ id: "this commit", subject: readFileSync(value, "utf8").split("\n")[0] ?? "" }]
      : execFileSync("git", ["log", "--format=%h%x09%ae%x09%s", arg], { encoding: "utf8" })
          .split("\n")
          .filter(Boolean)
          .map((line) => {
            const [id, authorEmail, subject] = line.split("\t");

            return { id, authorEmail, subject };
          });

  let failed = 0;

  for (const commit of commits) {
    for (const problem of lintCommit(commit)) {
      console.error(`${commit.id}: ${problem}`);
      failed++;
    }
  }

  if (failed) process.exit(1);

  console.log(`commit-lint: ${commits.length} commits ok`);
}
