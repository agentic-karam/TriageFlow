import type { IncomingComment } from "@triageflow/contracts";
import { afterAll, beforeAll, expect, it } from "vitest";
import { connectDatabase, type Database } from "../connect/connect.js";
import { createTestDatabase } from "../testing/test-database/test-database.js";
import { commentStore, type DecisionRecord, UnknownAccount } from "./comment-store.js";

let database: Database;
let drop: () => Promise<void>;
let store: ReturnType<typeof commentStore>;

const comment = (id: string, over: Partial<IncomingComment> = {}): IncomingComment => ({
  platform: "instagram",
  platformCommentId: id,
  platformPostId: "post_1",
  accountId: "ig_account_1",
  authorPlatformId: "author_1",
  authorHandle: "fan",
  text: "where can I buy this?",
  receivedAt: "2026-12-08T10:00:00.000Z",
  ...over,
});

const decision: DecisionRecord = {
  tierResolved: "classifier",
  label: "question",
  confidence: 0.93,
  action: "REPLY",
  replySource: "generated",
  modelVersion: "smoke-1",
  policyVersion: "1",
  llmCalls: 0,
  costUsd: 0,
  latencyMs: 41,
};

const count = async (table: string) =>
  Number((await database.$client.unsafe(`select count(*) from ${table}`))[0]?.count);

beforeAll(async () => {
  const created = await createTestDatabase("comment_store");

  drop = created.drop;
  database = connectDatabase(created.url);
  store = commentStore(database);

  const sql = database.$client;
  const [user] = await sql`insert into users (email) values ('owner@example.test') returning id`;
  const [workspace] = await sql`insert into workspaces (owner_id) values (${user?.id}) returning id`;

  await sql`
    insert into connected_accounts (workspace_id, platform, platform_account_id, display_name, token_ciphertext)
    values (${workspace?.id}, 'instagram', 'ig_account_1', 'Test', 'ciphertext')`;
});

afterAll(async () => {
  await database.$client.end();
  await drop();
});

it("stores the post, the comment and its decision", async () => {
  await store.recordDecision(comment("c_1"), decision);

  const [row] = await database.$client`
    select d.tier_resolved, d.label, d.action, d.reply_source, d.model_version, d.latency_ms, c.text, c.author_handle, p.platform_post_id
    from decisions d join comments c on c.id = d.comment_id join posts p on p.id = c.post_id
    where c.platform_comment_id = 'c_1'`;

  expect(row).toMatchObject({
    tier_resolved: "classifier",
    label: "question",
    action: "REPLY",
    reply_source: "generated",
    model_version: "smoke-1",
    latency_ms: 41,
    text: "where can I buy this?",
    author_handle: "fan",
    platform_post_id: "post_1",
  });
});

it("recording the same comment again changes nothing, so a retried activity is safe", async () => {
  await store.recordDecision(comment("c_2"), decision);

  const before = [await count("posts"), await count("comments"), await count("decisions")];

  await store.recordDecision(comment("c_2"), { ...decision, action: "NONE", replySource: undefined });

  expect([await count("posts"), await count("comments"), await count("decisions")]).toEqual(before);
  expect(
    await database.$client`
      select d.action from decisions d join comments c on c.id = d.comment_id where c.platform_comment_id = 'c_2'`,
  ).toEqual([{ action: "REPLY" }]);
});

it("does not restore comment text that retention has removed", async () => {
  await store.recordDecision(comment("c_3"), decision);
  await database.$client`update comments set text = null where platform_comment_id = 'c_3'`;
  await store.openHold(comment("c_3"), { reason: "integrity_check_failed" });

  expect(await database.$client`select text from comments where platform_comment_id = 'c_3'`).toEqual([{ text: null }]);
});

it("links a reply to its parent comment when the parent is known", async () => {
  await store.recordDecision(comment("c_parent"), decision);
  await store.recordDecision(comment("c_child", { parentCommentId: "c_parent" }), decision);
  await store.recordDecision(comment("c_orphan", { parentCommentId: "never_seen" }), decision);

  const rows = await database.$client`
    select c.platform_comment_id as id, p.platform_comment_id as parent
    from comments c left join comments p on p.id = c.parent_id
    where c.platform_comment_id in ('c_child', 'c_orphan') order by 1`;

  expect(rows).toEqual([
    { id: "c_child", parent: "c_parent" },
    { id: "c_orphan", parent: null },
  ]);
});

it("opens one hold per comment however often the activity runs", async () => {
  const held = comment("c_held");

  await store.openHold(held, { reason: "protected_label", suggestedAction: "HIDE" });
  await store.openHold(held, { reason: "protected_label", suggestedAction: "HIDE" });

  expect(
    await database.$client`
      select h.reason, h.suggested_action, h.suggested_reply, h.status
      from holds h join comments c on c.id = h.comment_id where c.platform_comment_id = 'c_held'`,
  ).toEqual([{ reason: "protected_label", suggested_action: "HIDE", suggested_reply: null, status: "open" }]);
});

it("five simultaneous calls for a comment never seen before leave one comment, one decision and one hold", async () => {
  const busy = comment("c_busy", { platformPostId: "post_busy" });

  await Promise.all([
    ...Array.from({ length: 5 }, () => store.openHold(busy, { reason: "creator_setting" })),
    ...Array.from({ length: 5 }, () => store.recordDecision(busy, decision)),
  ]);

  expect(
    await database.$client`
      select (select count(*)::int from holds h where h.comment_id = c.id) as holds,
             (select count(*)::int from decisions d where d.comment_id = c.id) as decisions
      from comments c where c.platform_comment_id = 'c_busy'`,
  ).toEqual([{ holds: 1, decisions: 1 }]);
});

it("a comment held again after its first hold was resolved gets a new hold", async () => {
  const held = comment("c_again");

  await store.openHold(held, { reason: "integrity_check_failed" });
  await database.$client`update holds set status = 'resolved'`;
  await store.openHold(held, { reason: "integrity_check_failed", suggestedReply: "Thanks!" });

  expect(
    await database.$client`
      select h.status, h.suggested_reply from holds h join comments c on c.id = h.comment_id
      where c.platform_comment_id = 'c_again' order by h.created_at`,
  ).toEqual([
    { status: "resolved", suggested_reply: null },
    { status: "open", suggested_reply: "Thanks!" },
  ]);
});

it("refuses a comment for an account that is not connected, and stores nothing", async () => {
  const before = await count("comments");

  await expect(store.recordDecision(comment("c_x", { accountId: "nobody" }), decision)).rejects.toBeInstanceOf(
    UnknownAccount,
  );
  await expect(store.recordDecision(comment("c_y", { platform: "facebook" }), decision)).rejects.toBeInstanceOf(
    UnknownAccount,
  );
  expect(await count("comments")).toBe(before);
});
