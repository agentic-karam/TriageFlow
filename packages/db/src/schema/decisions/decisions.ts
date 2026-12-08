import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { comments } from "../content/content.js";
import { action, holdReason, holdStatus, label, replySource, replyStatus, tier } from "../enums/enums.js";
import { users } from "../identity/identity.js";

const commentId = () =>
  uuid("comment_id")
    .notNull()
    .references(() => comments.id, { onDelete: "cascade" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

/** One row per comment: the audit record. It holds no comment text. */
export const decisions = pgTable(
  "decisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commentId: commentId(),
    tierResolved: tier("tier_resolved").notNull(),
    label: label("label").notNull(),
    confidence: real("confidence").notNull(),
    action: action("action").notNull(),
    replySource: replySource("reply_source"),
    modelVersion: text("model_version"),
    promptVersion: text("prompt_version"),
    policyVersion: text("policy_version").notNull(),
    llmCalls: integer("llm_calls").notNull().default(0),
    costUsd: numeric("cost_usd", { precision: 12, scale: 6 }).notNull().default("0"),
    latencyMs: integer("latency_ms").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("decisions_comment").on(t.commentId),
    index("decisions_created_action").on(t.createdAt, t.action),
  ],
);

export const decisionTrace = pgTable(
  "decision_trace",
  {
    decisionId: uuid("decision_id")
      .notNull()
      .references(() => decisions.id, { onDelete: "cascade" }),
    step: text("step").notNull(),
    inputRef: text("input_ref"),
    outputJson: jsonb("output_json"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.decisionId, t.step] })],
);

export const replies = pgTable("replies", {
  id: uuid("id").primaryKey().defaultRandom(),
  commentId: commentId(),
  platformReplyId: text("platform_reply_id").unique(),
  text: text("text").notNull(),
  status: replyStatus("status").notNull(),
  postedAt: timestamp("posted_at", { withTimezone: true }),
});

export const holds = pgTable(
  "holds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    commentId: commentId(),
    reason: holdReason("reason").notNull(),
    suggestedAction: action("suggested_action"),
    suggestedReply: text("suggested_reply"),
    status: holdStatus("status").notNull().default("open"),
    resolvedBy: uuid("resolved_by").references(() => users.id),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("holds_status_created").on(t.status, t.createdAt)],
);

export const feedbackEvents = pgTable("feedback_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  decisionId: uuid("decision_id")
    .notNull()
    .references(() => decisions.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  payloadJson: jsonb("payload_json").notNull(),
  createdAt: createdAt(),
});
