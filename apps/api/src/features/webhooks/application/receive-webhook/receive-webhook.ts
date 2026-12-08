import type { IncomingComment } from "@triageflow/contracts";

/** Redis-backed, ephemeral state for intake (ADR-0007). */
export type IntakeStore = {
  /** True only for the first caller with this key, for the dedup window. */
  claim(key: string): Promise<boolean>;
  release(key: string): Promise<void>;
  countComment(accountId: string, day: string): Promise<void>;
};

export type ReceiveDeps = {
  store: IntakeStore;
  /** Hands the comment to Temporal. The workflow id is derived from the comment id, so a repeat start is harmless. */
  startCommentWorkflow(comment: IncomingComment): Promise<void>;
};

/** Deduplicates, starts a workflow per new comment, and counts it. Does no model work (spec §7.4). */
export async function receiveComments(
  comments: readonly IncomingComment[],
  deps: ReceiveDeps,
): Promise<{ accepted: number; duplicates: number }> {
  let accepted = 0;

  for (const comment of comments) {
    const key = `${comment.platform}:${comment.platformCommentId}`;

    if (!(await deps.store.claim(key))) continue;

    try {
      await deps.startCommentWorkflow(comment);
    } catch (error) {
      await deps.store.release(key);

      throw error;
    }

    await deps.store.countComment(comment.accountId, comment.receivedAt.slice(0, 10));
    accepted++;
  }

  return { accepted, duplicates: comments.length - accepted };
}
