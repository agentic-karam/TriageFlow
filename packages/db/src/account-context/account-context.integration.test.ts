import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { UnknownAccount } from "../comment-store/comment-store.js";
import { connectDatabase, type Database } from "../connect/connect.js";
import { createTestDatabase } from "../testing/test-database/test-database.js";
import { loadAccountContext } from "./account-context.js";

let database: Database;
let drop: () => Promise<void>;
let workspaceId: string;
let accountId: string;

const load = () => loadAccountContext(database, { platform: "instagram", accountId: "ig_1" });

beforeAll(async () => {
  const created = await createTestDatabase("account_context");

  drop = created.drop;
  database = connectDatabase(created.url);
});

beforeEach(async () => {
  const sql = database.$client;

  await sql`truncate users, model_versions cascade`;

  const [user] = await sql`insert into users (email) values ('owner@example.test') returning id`;
  const [workspace] = await sql`
    insert into workspaces (owner_id, autonomy_preset) values (${user?.id}, 'cautious') returning id`;
  const [account] = await sql`
    insert into connected_accounts (workspace_id, platform, platform_account_id, display_name, token_ciphertext)
    values (${workspace?.id}, 'instagram', 'ig_1', 'Test', 'ciphertext') returning id`;

  workspaceId = workspace?.id;
  accountId = account?.id;
});

afterAll(async () => {
  await database.$client.end();
  await drop();
});

it("an account with nothing configured gets the workspace preset, empty lists, and thresholds nothing can reach", async () => {
  const context = await load();

  expect(context).toMatchObject({
    creatorPlatformId: "ig_1",
    settings: { preset: "cautious", overrides: {} },
    blocklist: [],
    allowlist: [],
    linkWhitelist: [],
    keywordRules: [],
    knowledgeText: "",
  });
  expect(context.acceptHi.praise).toBeGreaterThan(1);
  expect(context.acceptHi.spam).toBeGreaterThan(1);
});

it("the account's own settings win over the workspace default", async () => {
  const sql = database.$client;

  await sql`
    insert into policy_settings (workspace_id, matrix_json, blocklist)
    values (${workspaceId}, ${JSON.stringify({ preset: "autopilot", overrides: {} })}::jsonb, '{workspace-word}')`;
  expect((await load()).blocklist).toEqual(["workspace-word"]);

  await sql`
    insert into policy_settings (workspace_id, account_id, matrix_json, blocklist, allowlist, link_whitelist)
    values (${workspaceId}, ${accountId}, ${JSON.stringify({ preset: "autopilot", overrides: { spam: "HOLD" } })}::jsonb,
            '{account-word}', '{friend}', '{shop.example}')`;

  expect(await load()).toMatchObject({
    settings: { preset: "autopilot", overrides: { spam: "HOLD" } },
    blocklist: ["account-word"],
    allowlist: ["friend"],
    linkWhitelist: ["shop.example"],
  });
});

it("stored settings that do not fit the contract fail loudly", async () => {
  const sql = database.$client;

  await sql`
    insert into policy_settings (workspace_id, matrix_json)
    values (${workspaceId}, ${JSON.stringify({ preset: "autopilot", overrides: { spam: "DELETE_EVERYTHING" } })}::jsonb)`;

  await expect(load()).rejects.toThrow();
});

it("keyword rules come back in the contract's shape, scoped by platform post id", async () => {
  const sql = database.$client;
  const [post] = await sql`
    insert into posts (account_id, platform_post_id) values (${accountId}, 'ig_post_9') returning id`;

  await sql`
    insert into keyword_rules (account_id, keywords, messages, post_ids, smart_match, cooldown_hours, active_from, sent_count)
    values (${accountId}, '{LINK}', '{"Here you go: shop.example"}', ${[post?.id]}::uuid[], true, 12,
            '2026-12-01T00:00:00Z', 7)`;
  await sql`
    insert into keyword_rules (account_id, keywords, messages, enabled) values (${accountId}, '{price}', '{"It is 20"}', false)`;

  const rules = [...(await load()).keywordRules].sort((a, b) => a.cooldownHours - b.cooldownHours);

  expect(rules).toHaveLength(2);
  expect(rules[0]).toMatchObject({
    accountId: "ig_1",
    keywords: ["LINK"],
    messages: ["Here you go: shop.example"],
    postIds: ["ig_post_9"],
    smartMatch: true,
    cooldownHours: 12,
    activeFrom: "2026-12-01T00:00:00.000Z",
    enabled: true,
    sentCount: 7,
  });
  expect(rules[0]).not.toHaveProperty("activeUntil");
  expect(rules[1]).toMatchObject({ keywords: ["price"], postIds: [], enabled: false, cooldownHours: 24 });
});

it("knowledge is the workspace's active items only", async () => {
  const sql = database.$client;

  await sql`
    insert into knowledge_items (workspace_id, kind, title, body, active) values
      (${workspaceId}, 'faq', 'Shipping', 'We ship worldwide.', true),
      (${workspaceId}, 'faq', 'Old offer', 'Half price in May.', false),
      (${workspaceId}, 'faq', 'Returns', 'Thirty days.', true)`;

  expect((await load()).knowledgeText).toBe("Returns\nThirty days.\n\nShipping\nWe ship worldwide.");
});

it("thresholds come from the newest production model; a label it does not list is never accepted", async () => {
  const sql = database.$client;

  await sql`
    insert into model_versions (artifact_uri, metrics_json, thresholds_json, status, created_at) values
      ('gs://models/old', '{}', ${JSON.stringify({ accept_hi: { praise: 0.5 } })}::jsonb, 'production', '2026-11-01'),
      ('gs://models/new', '{}', ${JSON.stringify({ accept_hi: { praise: 0.9, question: 0.8 } })}::jsonb, 'production', '2026-12-01'),
      ('gs://models/next', '{}', ${JSON.stringify({ accept_hi: { praise: 0.1 } })}::jsonb, 'candidate', '2026-12-05')`;

  const { acceptHi } = await load();

  expect(acceptHi.praise).toBe(0.9);
  expect(acceptHi.question).toBe(0.8);
  expect(acceptHi.spam).toBeGreaterThan(1);
});

it("refuses an account that is not connected", async () => {
  await expect(loadAccountContext(database, { platform: "facebook", accountId: "ig_1" })).rejects.toBeInstanceOf(
    UnknownAccount,
  );
});
