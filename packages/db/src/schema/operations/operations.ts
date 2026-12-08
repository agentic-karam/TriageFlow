import { date, integer, jsonb, numeric, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { modelVersionStatus } from "../enums/enums.js";
import { connectedAccounts } from "../identity/identity.js";

export const modelVersions = pgTable("model_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  artifactUri: text("artifact_uri").notNull(),
  metricsJson: jsonb("metrics_json").notNull(),
  thresholdsJson: jsonb("thresholds_json").notNull(),
  status: modelVersionStatus("status").notNull().default("candidate"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

const count = (name: string) => integer(name).notNull().default(0);

/** Rollup for charts and budgets. */
export const usageDaily = pgTable(
  "usage_daily",
  {
    accountId: uuid("account_id")
      .notNull()
      .references(() => connectedAccounts.id, { onDelete: "cascade" }),
    date: date("date").notNull(),
    comments: count("comments"),
    llmCalls: count("llm_calls"),
    costUsd: numeric("cost_usd", { precision: 12, scale: 6 }).notNull().default("0"),
    replies: count("replies"),
    hides: count("hides"),
    holds: count("holds"),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.date] })],
);
