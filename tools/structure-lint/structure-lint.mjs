#!/usr/bin/env node
// Folder-structure rules from ADR-0011 (spec §3.1). Import direction lives in import-rules.mjs.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { lintImports } from "./import-rules.mjs";

const SOURCE = /\.(ts|tsx|mts|py)$/;
const TEST = /(\.test\.(ts|tsx|mts)|(^|\/)test_[^/]+\.py|_test\.py)$/;
const BANNED = new Set(["utils", "helpers", "common", "misc", "lib"]);
const MAX_FILES = 8;
const APP_SRC_DIRS = new Set(["features", "platform", "shared"]);
const ENTRY = /^main\.(ts|tsx|py)$/;
const DOOR = /^(index\.ts|__init__\.py)$/;

/** @returns {{rule: string, path: string, message: string}[]} */
export function lintRoot(root, kind) {
  const out = [];
  const src = join(root, "src");

  if (!existsSync(src)) return out;

  const report = (rule, path, message) => out.push({ rule, path: relative(root, path), message });
  const list = (dir) => readdirSync(dir, { withFileTypes: true }).filter((e) => !e.name.startsWith("."));

  for (const e of list(src)) {
    const p = join(src, e.name);

    if (kind === "app") {
      if (e.isDirectory() && !APP_SRC_DIRS.has(e.name))
        report("src-root", p, "src/ may contain only features/, platform/, shared/");
      if (e.isFile() && SOURCE.test(e.name) && !ENTRY.test(e.name))
        report("src-root", p, "only the entry point (main.*) may sit in src/");
    } else if (e.isFile() && SOURCE.test(e.name) && !DOOR.test(e.name)) {
      report("src-root", p, "a package's src/ holds only index.ts and folders");
    }
  }

  const features = join(src, "features");

  if (kind === "app" && existsSync(features)) {
    for (const f of list(features).filter((e) => e.isDirectory())) {
      const entries = list(join(features, f.name));

      if (!entries.some((e) => e.isFile() && DOOR.test(e.name)))
        report("feature-door", join(features, f.name), "a feature needs an index.ts public door");

      for (const e of entries) {
        if (e.isFile() && SOURCE.test(e.name) && !DOOR.test(e.name))
          report("feature-root", join(features, f.name, e.name), "a feature root holds only its public door");
      }
    }
  }

  const walk = (dir) => {
    const entries = list(dir);
    const sources = entries.filter((e) => e.isFile() && SOURCE.test(e.name) && !TEST.test(e.name));

    if (sources.length > MAX_FILES)
      report("folder-size", dir, `${sources.length} source files; the limit is ${MAX_FILES}`);

    for (const e of entries.filter((e) => e.isDirectory())) {
      const p = join(dir, e.name);

      if (BANNED.has(e.name))
        report("banned-folder", p, `"${e.name}" is a dumping-ground name; name the folder for what it does`);
      else walk(p);
    }
  };

  walk(src);

  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
  const { roots } = JSON.parse(
    readFileSync(join(dirname(fileURLToPath(import.meta.url)), "structure-lint.config.json"), "utf8"),
  );

  let failed = 0;

  for (const { path, kind } of roots) {
    for (const v of [...lintRoot(join(repo, path), kind), ...lintImports(join(repo, path))]) {
      console.error(`${path}/${v.path}: ${v.message} [${v.rule}]`);
      failed++;
    }
  }

  if (failed) process.exit(1);

  console.log(`structure-lint: ${roots.length} roots clean`);
}
