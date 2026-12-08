import { readFileSync } from "node:fs";
import { getTableName, isTable } from "drizzle-orm";
import { expect, it } from "vitest";
import * as db from "../index.js";

// The expected table names are read from the spec itself, so the schema and §12 cannot drift apart.
function tablesInSpec(): string[] {
  const spec = readFileSync(new URL("../../../../docs/ARCHITECTURE.md", import.meta.url), "utf8");
  const section = spec.slice(spec.indexOf("## 12. Data model"), spec.indexOf("## 13. Frontend"));
  const rows = section.split("\n").filter((line) => line.startsWith("| `"));

  return rows.flatMap((row) => [...(row.split("|")[1] ?? "").matchAll(/`([a-z_]+)`/g)].map((m) => m[1] as string));
}

it("defines exactly the tables of spec §12", () => {
  const defined = Object.values(db).flatMap((value) => (isTable(value) ? [getTableName(value)] : []));

  expect(tablesInSpec().length).toBeGreaterThan(15);
  expect(defined.sort()).toEqual(tablesInSpec().sort());
});
