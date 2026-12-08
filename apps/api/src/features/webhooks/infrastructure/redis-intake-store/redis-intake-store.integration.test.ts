import { createClient } from "redis";
import { afterAll, beforeAll, expect, it } from "vitest";
import { redisIntakeStore } from "./redis-intake-store.js";

// The local Redis from `make dev`: loopback only, no password. Database 15 keeps test keys away from dev data.
const redis = createClient({ url: "redis://127.0.0.1:6379/15" });
const store = redisIntakeStore(redis);

beforeAll(async () => {
  await redis.connect();
  await redis.flushDb();
});
afterAll(async () => {
  await redis.flushDb();
  await redis.quit();
});

it("only the first claim of a key succeeds, until it is released", async () => {
  expect(await store.claim("instagram:c_1")).toBe(true);
  expect(await store.claim("instagram:c_1")).toBe(false);
  await store.release("instagram:c_1");
  expect(await store.claim("instagram:c_1")).toBe(true);
});

it("ten simultaneous claims of one key produce exactly one winner", async () => {
  const results = await Promise.all(Array.from({ length: 10 }, () => store.claim("instagram:race")));

  expect(results.filter(Boolean)).toHaveLength(1);
});

it("claims and counters expire, so Redis never becomes the record", async () => {
  await store.countComment("acct_1", "2026-12-07");
  await store.countComment("acct_1", "2026-12-07");
  expect(await redis.get("usage:acct_1:2026-12-07:comments")).toBe("2");
  expect(await redis.ttl("usage:acct_1:2026-12-07:comments")).toBeGreaterThan(0);
  expect(await redis.ttl("webhook:seen:instagram:c_1")).toBeGreaterThan(0);
});
