import type { IntakeStore } from "../../application/receive-webhook/receive-webhook.js";

// Meta retries a failed delivery for up to 36 hours, so a claim must outlive that.
const DEDUP_TTL_SECONDS = 48 * 60 * 60;
const COUNTER_TTL_SECONDS = 8 * 24 * 60 * 60;

/** The four Redis commands intake uses; a node-redis client satisfies this. */
type IntakeRedis = {
  set(key: string, value: string, options: { NX: true; EX: number }): Promise<unknown>;
  del(key: string): Promise<unknown>;
  incr(key: string): Promise<unknown>;
  expire(key: string, seconds: number): Promise<unknown>;
};

/** Ephemeral intake state in Redis (ADR-0007): losing it costs a duplicate check, never data. */
export function redisIntakeStore(redis: IntakeRedis): IntakeStore {
  return {
    // SET NX answers "OK" only to the first caller, atomically.
    claim: async (key) => (await redis.set(`webhook:seen:${key}`, "1", { NX: true, EX: DEDUP_TTL_SECONDS })) === "OK",
    release: async (key) => void (await redis.del(`webhook:seen:${key}`)),
    countComment: async (accountId, day) => {
      const key = `usage:${accountId}:${day}:comments`;

      await redis.incr(key);
      await redis.expire(key, COUNTER_TTL_SECONDS);
    },
  };
}
