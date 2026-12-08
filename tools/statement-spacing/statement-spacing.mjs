#!/usr/bin/env node
// One empty line between statements of different kinds; statements of the same kind may sit together (ADR-0028).
// Usage: statement-spacing.mjs [--fix] [files...]   (no files: every tracked source file)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseSync } from "oxc-parser";

const SOURCE = /\.(ts|tsx|mts|cts|js|mjs|cjs|jsx)$/;
const LISTS = {
  Program: "body",
  BlockStatement: "body",
  StaticBlock: "body",
  TSModuleBlock: "body",
  SwitchCase: "consequent",
};
// Always set apart, even from one another.
const STANDALONE = new Set(["FunctionDeclaration", "ClassDeclaration", "TSEnumDeclaration", "TSModuleDeclaration"]);
const KINDS = {
  ImportDeclaration: "import",
  TSTypeAliasDeclaration: "type",
  TSInterfaceDeclaration: "type",
  ForStatement: "for",
  ForInStatement: "for",
  ForOfStatement: "for",
  WhileStatement: "while",
  DoWhileStatement: "while",
};

function kindOf(node) {
  if (
    (node.type === "ExportNamedDeclaration" || node.type === "ExportDefaultDeclaration") &&
    node.declaration?.type.endsWith("Declaration")
  )
    return kindOf(node.declaration);
  if (STANDALONE.has(node.type)) return { name: "declaration", standalone: true };
  if (node.type === "VariableDeclaration") return { name: node.kind };
  if (node.type === "ExpressionStatement") return { name: node.directive ? "directive" : "expression" };
  if (node.type.startsWith("Export")) return { name: "export" };

  return { name: KINDS[node.type] ?? node.type.replace(/Statement$/, "").toLowerCase() };
}

function parse(file, source) {
  const result = parseSync(file, source);

  if (result.errors.length > 0) throw new Error(`${file}: cannot parse (${result.errors[0].message})`);

  return result.program;
}

/** Every place two neighbouring statements of different kinds have no empty line between them. */
function gaps(file, source) {
  const found = [];
  const visit = (node) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);

    const list = node[LISTS[node.type]];

    if (Array.isArray(list)) {
      for (let i = 1; i < list.length; i++) {
        const [prev, next] = [list[i - 1], list[i]];
        const [a, b] = [kindOf(prev), kindOf(next)];

        if (a.name === b.name && !a.standalone) continue;

        const between = source.slice(prev.end, next.start);
        const newline = between.indexOf("\n");

        if (newline === -1 || /\n[ \t]*\r?\n/.test(between)) continue; // same line, or already spaced

        found.push({
          // Insert after the end of the previous statement's line, so a comment above the next statement stays with it.
          at: prev.end + newline + 1,
          eol: between[newline - 1] === "\r" ? "\r\n" : "\n",
          line: source.slice(0, next.start).split("\n").length,
          message: `expected an empty line between ${a.name} and ${b.name}`,
        });
      }
    }

    for (const value of Object.values(node)) visit(value);
  };

  visit(parse(file, source));

  return found;
}

/** @returns {{line: number, message: string}[]} */
export function findSpacingProblems(file, source) {
  return gaps(file, source)
    .map(({ line, message }) => ({ line, message }))
    .sort((x, y) => x.line - y.line);
}

/** @returns {string} the source with the missing empty lines added */
export function fixSpacing(file, source) {
  let out = source;

  for (const gap of gaps(file, source).sort((x, y) => y.at - x.at))
    out = out.slice(0, gap.at) + gap.eol + out.slice(gap.at);

  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const fix = args.includes("--fix");
  const named = args.filter((a) => a !== "--fix");
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const files = (
    named.length
      ? named
      : execFileSync("git", ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard"], {
          encoding: "utf8",
        })
          .split("\n")
          .map((f) => root + f)
  ).filter((f) => SOURCE.test(f));

  let problems = 0;
  let changed = 0;

  for (const file of files) {
    const source = readFileSync(file, "utf8");

    if (fix) {
      const out = fixSpacing(file, source);

      if (out !== source) {
        writeFileSync(file, out);
        changed++;
      }

      continue;
    }

    for (const p of findSpacingProblems(file, source)) {
      console.error(`${file.replace(root, "")}:${p.line} ${p.message}`);
      problems++;
    }
  }

  if (fix) console.log(`statement-spacing: ${changed} of ${files.length} files changed`);
  else if (problems) {
    console.error(`statement-spacing: ${problems} places need an empty line. Run \`pnpm format\` to add them.`);
    process.exit(1);
  } else console.log(`statement-spacing: ${files.length} files clean`);
}
