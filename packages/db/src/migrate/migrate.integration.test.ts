import postgres from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { applyMigrations } from "./migrate.js";

// The local Postgres from `make dev`: loopback only, trust auth, so this URL holds no secret.
const SERVER = "postgres://postgres@127.0.0.1:5432";
const database = `tf_test_${process.pid}`;
const admin = postgres(`${SERVER}/postgres`, { max: 1, onnotice: () => {} });

let sql: postgres.Sql;

beforeAll(async () => {
  await admin.unsafe(`create database ${database}`);
  await applyMigrations(`${SERVER}/${database}`);
  sql = postgres(`${SERVER}/${database}`, { max: 1 });
});

afterAll(async () => {
  await sql?.end();
  await admin.unsafe(`drop database if exists ${database} with (force)`);
  await admin.end();
});

async function insertComment(platformCommentId: string) {
  const [user] = await sql`insert into users (email) values (${`${platformCommentId}@example.test`}) returning id`;
  const [workspace] = await sql`insert into workspaces (owner_id) values (${user?.id}) returning id`;
  const [account] = await sql`
    insert into connected_accounts (workspace_id, platform, platform_account_id, display_name, token_ciphertext)
    values (${workspace?.id}, 'instagram', ${platformCommentId}, 'Test', 'ciphertext') returning id`;
  const [post] = await sql`insert into posts (account_id, platform_post_id) values (${account?.id}, 'p1') returning id`;

  return sql`
    insert into comments (post_id, platform_comment_id, author_handle, author_platform_id, text, received_at)
    values (${post?.id}, ${platformCommentId}, 'someone', 'a1', 'hello', now()) returning id`;
}

it("creates every table and is safe to apply twice", async () => {
  await applyMigrations(`${SERVER}/${database}`);

  const tables = await sql`select table_name from information_schema.tables where table_schema = 'public'`;

  expect(tables).toHaveLength(18);
});

it("a platform comment id can be stored only once", async () => {
  await insertComment("dup_1");
  await expect(sql`
    insert into comments (post_id, platform_comment_id, author_handle, author_platform_id, received_at)
    select post_id, platform_comment_id, 'x', 'y', now() from comments where platform_comment_id = 'dup_1'`).rejects.toThrow(
    /comments_platform_comment_id/,
  );
});

it("a comment has at most one decision, and its label must be a known label", async () => {
  const [comment] = await insertComment("dec_1");
  const decide = (label: string) => sql`
    insert into decisions (comment_id, tier_resolved, label, confidence, action, policy_version, latency_ms)
    values (${comment?.id}, 'rules', ${label}, 1, 'NONE', 'p-1', 3)`;

  await expect(decide("angry")).rejects.toThrow(/invalid input value for enum label/);
  await decide("neutral");
  await expect(decide("neutral")).rejects.toThrow(/decisions_comment/);
});

it("a keyword rule needs a keyword and between one and five messages", async () => {
  await insertComment("kw_1");

  const [account] = await sql`select id from connected_accounts where platform_account_id = 'kw_1'`;
  const rule = (keywords: string[], messages: string[]) =>
    sql`insert into keyword_rules (account_id, keywords, messages) values (${account?.id}, ${keywords}, ${messages})`;

  await expect(rule([], ["hi"])).rejects.toThrow(/keyword_rules_keywords_present/);
  await expect(rule(["link"], ["1", "2", "3", "4", "5", "6"])).rejects.toThrow(/keyword_rules_message_variants/);
  await rule(["link"], ["Here you go"]);
});

it("a decision can be recorded as settled by a keyword rule", async () => {
  const [comment] = await insertComment("kwd_1");

  await sql`
    insert into decisions (comment_id, tier_resolved, label, confidence, action, reply_source, policy_version, latency_ms)
    values (${comment?.id}, 'keyword', 'question', 1, 'REPLY', 'keyword', 'p-1', 2)`;

  const [row] = await sql`select tier_resolved, llm_calls from decisions where comment_id = ${comment?.id}`;

  expect(row).toMatchObject({ tier_resolved: "keyword", llm_calls: 0 });
});
