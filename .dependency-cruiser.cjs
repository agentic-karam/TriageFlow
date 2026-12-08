// Import-direction rules from ADR-0011 (spec §3.1). Folder shape is tools/structure-lint's job.
const SRC = "^((?:apps|packages)/[^/]+/src)";
const layer = (from, banned) => ({
  name: `layer-${from}`,
  severity: "error",
  comment: `${from} may not import from ${banned.join(", ")} (interface -> application -> domain; infrastructure -> application, domain)`,
  from: { path: `${SRC}/features/([^/]+)/${from}/` },
  to: { path: `$1/features/$2/(${banned.join("|")})/` },
});

module.exports = {
  forbidden: [
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
    {
      name: "feature-public-door",
      severity: "error",
      comment: "Import another feature only through its index.ts",
      from: { path: `${SRC}/features/([^/]+)/` },
      to: { path: "^$1/features/[^/]+/.+", pathNot: ["^$1/features/$2/", "^$1/features/[^/]+/index\\.ts$"] },
    },
    {
      name: "feature-public-door-from-outside",
      severity: "error",
      comment: "Code outside features/ imports a feature only through its index.ts",
      from: { path: `${SRC}/`, pathNot: `${SRC}/features/` },
      to: { path: "^$1/features/[^/]+/.+", pathNot: "^$1/features/[^/]+/index\\.ts$" },
    },
    {
      name: "platform-not-features",
      severity: "error",
      from: { path: `${SRC}/platform/` },
      to: { path: "^$1/features/" },
    },
    {
      name: "shared-imports-nothing-above",
      severity: "error",
      from: { path: `${SRC}/shared/` },
      to: { path: "^$1/(features|platform)/" },
    },
    layer("domain", ["application", "infrastructure", "interface"]),
    {
      name: "domain-not-platform",
      severity: "error",
      from: { path: `${SRC}/features/[^/]+/domain/` },
      to: { path: "^$1/platform/" },
    },
    layer("application", ["infrastructure", "interface"]),
    layer("infrastructure", ["interface"]),
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(node_modules|\\.next|dist|\\.venv)" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.base.json" },
  },
};
