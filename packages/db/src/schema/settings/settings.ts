import { sql } from "drizzle-orm";
import { boolean, check, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { connectedAccounts, workspaces } from "../identity/identity.js";

const accountId = () =>
  uuid("account_id")
    .notNull()
    .references(() => connectedAccounts.id, { onDelete: "cascade" });
const textList = (name: string) => text(name).array().notNull().default(sql`'{}'`);

/** A row with no account is the workspace default; an account row overrides it. */
export const policySettings = pgTable(
  "policy_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    accountId: uuid("account_id").references(() => connectedAccounts.id, { onDelete: "cascade" }),
    matrixJson: jsonb("matrix_json").notNull(),
    blocklist: textList("blocklist"),
    allowlist: textList("allowlist"),
    linkWhitelist: textList("link_whitelist"),
    pacing: jsonb("pacing"),
  },
  (t) => [unique("policy_settings_scope").on(t.workspaceId, t.accountId).nullsNotDistinct()],
);

/** Creator-defined instant replies (spec §4.6, ADR-0021). */
export const keywordRules = pgTable(
  "keyword_rules",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: accountId(),
    keywords: text("keywords").array().notNull(),
    messages: text("messages").array().notNull(),
    postIds: uuid("post_ids").array().notNull().default(sql`'{}'`),
    smartMatch: boolean("smart_match").notNull().default(false),
    cooldownHours: integer("cooldown_hours").notNull().default(24),
    activeFrom: timestamp("active_from", { withTimezone: true }),
    activeUntil: timestamp("active_until", { withTimezone: true }),
    enabled: boolean("enabled").notNull().default(true),
    matchCount: integer("match_count").notNull().default(0),
    sentCount: integer("sent_count").notNull().default(0),
  },
  (t) => [
    check("keyword_rules_keywords_present", sql`cardinality(${t.keywords}) >= 1`),
    check("keyword_rules_message_variants", sql`cardinality(${t.messages}) between 1 and 5`),
  ],
);

export const voiceProfiles = pgTable("voice_profiles", {
  accountId: accountId().primaryKey(),
  styleGuide: text("style_guide"),
  examplesJson: jsonb("examples_json"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// shortcut: no `embedding` column yet, add it when the knowledge-base embeddings question (spec §20) is decided
export const knowledgeItems = pgTable("knowledge_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  workspaceId: uuid("workspace_id")
    .notNull()
    .references(() => workspaces.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  active: boolean("active").notNull().default(true),
});
