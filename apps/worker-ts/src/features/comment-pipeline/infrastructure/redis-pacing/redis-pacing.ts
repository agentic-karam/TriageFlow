import { createHash } from "node:crypto";
import type { RedisClientType } from "redis";
import { foldForMatching, normalizeText } from "../../../cascade/index.js";
import type { PipelineActivities } from "../../application/process-comment/process-comment.js";

// A flood is the same text many times in a short burst; the count forgets a text ten quiet minutes after its last sighting.
const DUPLICATE_WINDOW_SECONDS = 10 * 60;
const HOUR_SECONDS = 60 * 60;
const DAY_SECONDS = 24 * HOUR_SECONDS;

/** Thrown when an account has used its replies for this hour. Temporal retries the activity with backoff (spec §8.2). */
export class ReplyLimitReached extends Error {
  constructor() {
    super("reply limit reached for this hour");
    this.name = "ReplyLimitReached";
  }
}

export type PacingLimits = { repliesPerHour: number; llmCallsPerDay: number; now?: () => Date };

type Pacing = Pick<
  PipelineActivities,
  "countDuplicates" | "keywordCooldownFree" | "acquireReplySlot" | "llmBudgetAvailable"
>;

/** The pipeline's counters and limits in Redis (ADR-0007): losing them loosens a limit for a while, never loses data. */
export function redisPacing(redis: RedisClientType, limits: PacingLimits): Pacing {
  const now = limits.now ?? (() => new Date());

  // INCR is atomic, so concurrent callers each see a distinct count. The window is part of the key, so
  // refreshing the expiry on every call cannot extend a window.
  async function countInWindow(key: string, ttlSeconds: number): Promise<number> {
    const [count] = await redis.multi().incr(key).expire(key, ttlSeconds).exec();

    return Number(count);
  }

  return {
    async countDuplicates(comment) {
      // Comment text is untrusted and private: only its hash reaches Redis (rule 3).
      const digest = createHash("sha256")
        .update(foldForMatching(normalizeText(comment.text)))
        .digest("hex");
      const seen = await countInWindow(`duplicates:${comment.accountId}:${digest}`, DUPLICATE_WINDOW_SECONDS);

      return seen - 1;
    },

    async keywordCooldownFree(ruleId, authorPlatformId, cooldownHours) {
      if (cooldownHours <= 0) return true;

      // SET NX answers "OK" only to the first caller inside the cooldown.
      const claimed = await redis.set(`keyword-cooldown:${ruleId}:${authorPlatformId}`, "1", {
        condition: "NX",
        expiration: { type: "EX", value: cooldownHours * HOUR_SECONDS },
      });

      return claimed === "OK";
    },

    async acquireReplySlot(accountId) {
      const hour = now().toISOString().slice(0, 13);
      const used = await countInWindow(`reply-slots:${accountId}:${hour}`, 2 * HOUR_SECONDS);

      if (used > limits.repliesPerHour) throw new ReplyLimitReached();
    },

    // shortcut: counts calls, not spend; switch to INCRBYFLOAT of the real cost once the Claude tier reports usage (V09).
    async llmBudgetAvailable(accountId) {
      const day = now().toISOString().slice(0, 10);
      const used = await countInWindow(`llm-calls:${accountId}:${day}`, 2 * DAY_SECONDS);

      return used <= limits.llmCallsPerDay;
    },
  };
}
