import type { IncomingComment } from "@triageflow/contracts";
import { createClient } from "redis";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { ReplyLimitReached, redisPacing } from "./redis-pacing.js";

// The local Redis from `make dev`: loopback only, no password. Database 13 keeps test keys away from dev data.
const redis = createClient({ url: "redis://127.0.0.1:6379/13" });

let now = new Date("2026-12-07T10:15:00Z");

const pacing = redisPacing(redis, { repliesPerHour: 3, llmCallsPerDay: 2, now: () => now });

const comment = (text: string, over: Partial<IncomingComment> = {}): IncomingComment => ({
  platform: "instagram",
  platformCommentId: "c",
  platformPostId: "p",
  accountId: "acct",
  authorPlatformId: "u",
  authorHandle: "fan",
  text,
  receivedAt: "2026-12-07T10:15:00.000Z",
  ...over,
});

beforeAll(() => redis.connect());
beforeEach(async () => {
  now = new Date("2026-12-07T10:15:00Z");
  await redis.flushDb();
});
afterAll(async () => {
  await redis.flushDb();
  await redis.quit();
});

it("counts earlier comments with the same text on the same account, ignoring case, accents and invisible characters", async () => {
  expect(await pacing.countDuplicates(comment("Check my page"))).toBe(0);
  expect(await pacing.countDuplicates(comment("CHECK my páge"))).toBe(1);
  expect(await pacing.countDuplicates(comment("check​ my page"))).toBe(2);
  expect(await pacing.countDuplicates(comment("check my page", { accountId: "other" }))).toBe(0);
  expect(await pacing.countDuplicates(comment("something else"))).toBe(0);
});

it("never puts comment text in a Redis key or value", async () => {
  await pacing.countDuplicates(comment("zebra-marker secret words"));

  const keys = await redis.keys("*");
  const values = await Promise.all(keys.map((key) => redis.get(key)));

  expect(JSON.stringify([keys, values])).not.toMatch(/zebra|secret/i);
  expect(await redis.ttl(keys[0] as string)).toBeGreaterThan(0);
});

it("a keyword rule's cooldown is per commenter and per rule", async () => {
  expect(await pacing.keywordCooldownFree("k_1", "u_1", 24)).toBe(true);
  expect(await pacing.keywordCooldownFree("k_1", "u_1", 24)).toBe(false);
  expect(await pacing.keywordCooldownFree("k_1", "u_2", 24)).toBe(true);
  expect(await pacing.keywordCooldownFree("k_2", "u_1", 24)).toBe(true);
  expect(await redis.ttl("keyword-cooldown:k_1:u_1")).toBeGreaterThan(24 * 3600 - 5);
});

it("a rule with no cooldown always answers", async () => {
  expect(await pacing.keywordCooldownFree("k_3", "u_1", 0)).toBe(true);
  expect(await pacing.keywordCooldownFree("k_3", "u_1", 0)).toBe(true);
});

it("reply slots run out at the hourly cap with a retryable error, and return in the next hour", async () => {
  await pacing.acquireReplySlot("acct");
  await pacing.acquireReplySlot("acct");
  await pacing.acquireReplySlot("acct");
  await expect(pacing.acquireReplySlot("acct")).rejects.toBeInstanceOf(ReplyLimitReached);
  await pacing.acquireReplySlot("other-account");

  now = new Date("2026-12-07T11:00:01Z");
  await pacing.acquireReplySlot("acct");
});

it("ten simultaneous requests for three slots grant exactly three", async () => {
  const results = await Promise.allSettled(Array.from({ length: 10 }, () => pacing.acquireReplySlot("busy")));

  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(3);
});

it("the daily LLM budget is reserved call by call and resets the next day", async () => {
  expect(await pacing.llmBudgetAvailable("acct")).toBe(true);
  expect(await pacing.llmBudgetAvailable("acct")).toBe(true);
  expect(await pacing.llmBudgetAvailable("acct")).toBe(false);

  now = new Date("2026-12-08T00:00:01Z");
  expect(await pacing.llmBudgetAvailable("acct")).toBe(true);
});
