// Import-direction rules from ADR-0011 (spec §3.1) for TypeScript sources under <root>/src.
// shortcut: imports are found with a regular expression over relative specifiers, not a parser;
// upgrade when path aliases inside an app or imports hidden in template strings appear.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const SOURCE = /\.(ts|tsx|mts)$/;
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)["'](\.{1,2}\/[^"']+)["']/g;
const COMMENT = /\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm;
const LAYERS = ["interface", "infrastructure", "application", "domain"]; // outermost first
const BANNED_BELOW = { domain: 3, application: 2, infrastructure: 1, interface: 0 };

function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith(".") || e.name === "node_modules") return [];

    const p = join(dir, e.name);

    return e.isDirectory() ? sources(p) : SOURCE.test(e.name) ? [p] : [];
  });
}

function resolveImport(from, spec) {
  const base = resolve(dirname(from), spec.replace(/\.(js|jsx|mjs)$/, ""));
  const candidates = [`${base}.ts`, `${base}.tsx`, `${base}.mts`, join(base, "index.ts"), resolve(dirname(from), spec)];

  return candidates.find((c) => existsSync(c) && statSync(c).isFile());
}

// "features/a/domain/d/d.ts" -> { area: "features", feature: "a", layer: "domain", door: false }
function place(src, file) {
  const [area, feature, third] = relative(src, file).split(sep);

  if (area !== "features") return { area };

  return { area, feature, layer: LAYERS.includes(third) ? third : undefined, door: third === "index.ts" };
}

function check(from, to) {
  if (to.area === "features" && !(from.area === "features" && from.feature === to.feature)) {
    if (from.area === "platform") return ["platform-direction", "platform may not import features"];
    if (from.area === "shared") return ["shared-direction", "shared may not import features or platform"];
    if (!to.door) return ["feature-door", "import another feature only through its index.ts"];
  }
  if (from.area === "shared" && to.area === "platform")
    return ["shared-direction", "shared may not import features or platform"];
  if (from.layer === "domain" && to.area === "platform") return ["layer-direction", "domain may not import platform"];
  if (from.layer && to.layer && from.feature === to.feature) {
    if (LAYERS.indexOf(to.layer) < BANNED_BELOW[from.layer])
      return ["layer-direction", `${from.layer} may not import ${to.layer}`];
  }
}

/** @returns {{rule: string, path: string, message: string}[]} */
export function lintImports(root) {
  const src = join(root, "src");

  if (!existsSync(src)) return [];

  const out = [];
  const graph = new Map();

  for (const file of sources(src)) {
    const edges = [];

    for (const [, spec] of readFileSync(file, "utf8").replace(COMMENT, "").matchAll(IMPORT)) {
      const target = resolveImport(file, spec);

      if (!target?.startsWith(src + sep)) continue;

      edges.push(target);

      const found = check(place(src, file), place(src, target));

      if (found) out.push({ rule: found[0], path: relative(root, file), message: `${found[1]} (${spec})` });
    }

    graph.set(file, edges);
  }

  const state = new Map(); // 1 = on the current path, 2 = finished
  const visit = (file, path) => {
    state.set(file, 1);

    for (const next of graph.get(file) ?? []) {
      if (state.get(next) === 1) {
        const loop = [...path.slice(path.indexOf(next)), next].map((f) => relative(src, f)).join(" -> ");

        out.push({ rule: "cycle", path: relative(root, next), message: `import cycle: ${loop}` });
      } else if (!state.has(next)) visit(next, [...path, next]);
    }

    state.set(file, 2);
  };

  for (const file of graph.keys()) if (!state.has(file)) visit(file, [file]);

  return out;
}
