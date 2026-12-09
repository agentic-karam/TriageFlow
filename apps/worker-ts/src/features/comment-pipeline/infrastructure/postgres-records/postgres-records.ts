import { commentStore, type Database, loadAccountContext } from "@triageflow/db";
import type { PipelineActivities } from "../../application/process-comment/process-comment.js";

type Records = Pick<PipelineActivities, "loadContext" | "openHold" | "recordOutcome">;

/** The pipeline's durable reads and writes on Postgres. Each is safe for Temporal to run again. */
export function postgresRecords(database: Database, options: { policyVersion: string; now?: () => Date }): Records {
  const store = commentStore(database);
  const now = options.now ?? (() => new Date());

  return {
    loadContext: (comment) => loadAccountContext(database, comment),
    openHold: (comment, hold) => store.openHold(comment, hold),

    async recordOutcome(result, comment) {
      await store.recordDecision(comment, {
        tierResolved: result.tierResolved,
        label: result.label,
        confidence: result.confidence,
        action: result.action,
        ...(result.replySource ? { replySource: result.replySource } : {}),
        ...(result.modelVersion ? { modelVersion: result.modelVersion } : {}),
        policyVersion: options.policyVersion,
        llmCalls: result.llmCalls,
        // shortcut: no spend is known until the Claude tier reports usage (V09).
        costUsd: 0,
        // From the comment's arrival to this record, the humanising delay included.
        latencyMs: Math.max(0, now().getTime() - new Date(comment.receivedAt).getTime()),
      });
    },
  };
}
