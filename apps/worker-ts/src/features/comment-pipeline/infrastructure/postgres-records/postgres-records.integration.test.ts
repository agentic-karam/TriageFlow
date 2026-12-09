import type { IncomingComment } from "@triageflow/contracts";
import { connectDatabase, type Database } from "@triageflow/db";
import { createTestDatabase } from "@triageflow/db/testing";
import { createClient } from "redis";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { type PipelineActivities, processComment } from "../../application/process-comment/process-comment.js";
import { redisPacing } from "../redis-pacing/redis-pacing.js";
import { postgresRecords } from "./postgres-records.js";

// The pipeline on its real stores: Postgres and Redis are real; the classifier, Claude and Meta are stand-ins.
const redis = createClient({ url: "redis://127.0.0.1:6379/14" });

let database: Database;
let drop: () => Promise<void>;
let activities: PipelineActivities;
let sent: { commentId: string; text: string }[];
let hidden: string[];
let classifyAs: { topLabel: "praise" | "threat" | "spam"; confidence: number };

const comment = (id: string, text: string, over: Partial<IncomingComment> = {}): IncomingComment => ({
  platform: "instagram",
  platformCommentId: id,
  platformPostId: "post_1",
  accountId: "ig_1",
  authorPlatformId: `author_${id}`,
  authorHandle: "fan",
  text,
  receivedAt: "2026-12-08T10:00:00.000Z",
  ...over,
});

const stored = (id: string) => database.$client`
  select d.tier_resolved, d.label, d.action, d.reply_source, d.policy_version, d.latency_ms,
         (select count(*)::int from holds h where h.comment_id = c.id) as holds
  from comments c join decisions d on d.comment_id = c.id where c.platform_comment_id = ${id}`;

beforeAll(async () => {
  const created = await createTestDatabase("worker_pipeline");

  drop = created.drop;
  database = connectDatabase(created.url);
  await redis.connect();

  const sql = database.$client;
  const [user] = await sql`insert into users (email) values ('owner@example.test') returning id`;
  const [workspace] = await sql`insert into workspaces (owner_id) values (${user?.id}) returning id`;
  const [account] = await sql`
    insert into connected_accounts (workspace_id, platform, platform_account_id, display_name, token_ciphertext)
    values (${workspace?.id}, 'instagram', 'ig_1', 'Test', 'ciphertext') returning id`;

  await sql`
    insert into keyword_rules (account_id, keywords, messages) values (${account?.id}, '{link}', '{"Here it is: shop.example"}')`;
  await sql`
    insert into model_versions (artifact_uri, metrics_json, thresholds_json, status)
    values ('gs://models/test', '{}', ${JSON.stringify({ accept_hi: { praise: 0.9, threat: 0.9, spam: 0.9 } })}::jsonb, 'production')`;
});

beforeEach(async () => {
  await redis.flushDb();
  sent = [];
  hidden = [];
  classifyAs = { topLabel: "praise", confidence: 0.97 };
  activities = {
    ...postgresRecords(database, { policyVersion: "test-1", now: () => new Date("2026-12-08T10:00:02.500Z") }),
    ...redisPacing(redis, { repliesPerHour: 100, llmCallsPerDay: 100 }),
    classify: async () => ({ ...classifyAs, modelVersion: "test-model" }),
    adjudicate: async () => {
      throw new Error("the LLM tier was not expected in this test");
    },
    generateReply: async () => "Thank you!",
    wait: async () => {},
    postReply: async (target, text) => void sent.push({ commentId: target.platformCommentId, text }),
    hideComment: async (target) => void hidden.push(target.platformCommentId),
  };
});

afterAll(async () => {
  await redis.flushDb();
  await redis.quit();
  await database.$client.end();
  await drop();
});

it("a keyword comment gets the creator's stored message and an audit row, with no model writing anything", async () => {
  const result = await processComment(comment("k1", "can I get the link please"), activities, { replyDelayMs: 0 });

  expect(result).toMatchObject({ action: "REPLY", replySource: "keyword", tierResolved: "keyword", llmCalls: 0 });
  expect(sent).toEqual([{ commentId: "k1", text: "Here it is: shop.example" }]);
  expect(await stored("k1")).toEqual([
    {
      tier_resolved: "keyword",
      label: "praise",
      action: "REPLY",
      reply_source: "keyword",
      policy_version: "test-1",
      latency_ms: 2500,
      holds: 0,
    },
  ]);
});

it("the same person asking again inside the cooldown is recorded but not answered twice", async () => {
  const again = { authorPlatformId: "same_person" };

  await processComment(comment("k2", "link?", again), activities, { replyDelayMs: 0 });
  await processComment(comment("k3", "link!!", again), activities, { replyDelayMs: 0 });

  expect(sent.map((reply) => reply.commentId)).toEqual(["k2"]);
  expect(await stored("k3")).toMatchObject([{ action: "NONE", reply_source: null }]);
});

it("a threat is hidden, held for the creator, and recorded", async () => {
  classifyAs = { topLabel: "threat", confidence: 0.99 };

  const result = await processComment(comment("t1", "invented threatening text"), activities, { replyDelayMs: 0 });

  expect(result).toMatchObject({ action: "HIDE", holdReason: "protected_label" });
  expect(hidden).toEqual(["t1"]);
  expect(sent).toEqual([]);
  expect(await stored("t1")).toMatchObject([{ label: "threat", action: "HIDE", holds: 1 }]);
  expect(await database.$client`select reason, suggested_action, status from holds`).toEqual([
    { reason: "protected_label", suggested_action: "HIDE", status: "open" },
  ]);
});

it("running the whole pipeline again for one comment leaves one decision and one hold", async () => {
  classifyAs = { topLabel: "threat", confidence: 0.99 };

  await processComment(comment("t2", "invented threatening text two"), activities, { replyDelayMs: 0 });
  await processComment(comment("t2", "invented threatening text two"), activities, { replyDelayMs: 0 });

  expect(await stored("t2")).toMatchObject([{ holds: 1 }]);
});
