import type { Action, Decision, HoldReason, IncomingComment } from "@triageflow/contracts";
import { and, eq, sql } from "drizzle-orm";
import type { Database } from "../connect/connect.js";
import { comments, posts } from "../schema/content/content.js";
import { decisions, holds } from "../schema/decisions/decisions.js";
import { connectedAccounts } from "../schema/identity/identity.js";

/** The audit facts as the pipeline knows them; the store supplies the comment's id and the time. */
export type DecisionRecord = Omit<Decision, "commentId" | "createdAt">;

/** The comment names an account nobody has connected. Retrying cannot help. */
export class UnknownAccount extends Error {
  constructor() {
    super("no connected account for this comment");
    this.name = "UnknownAccount";
  }
}

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

// Finds or creates the comment's row (and its post) and returns the row id. An existing row is left as it
// is: a retry must not restore text that retention has removed (spec §12).
async function ensureComment(tx: Transaction, comment: IncomingComment): Promise<string> {
  const [account] = await tx
    .select({ id: connectedAccounts.id })
    .from(connectedAccounts)
    .where(
      and(eq(connectedAccounts.platform, comment.platform), eq(connectedAccounts.platformAccountId, comment.accountId)),
    );

  if (!account) throw new UnknownAccount();

  // "do update" with a no-op set, not "do nothing": only an update returns the existing row's id.
  const [post] = await tx
    .insert(posts)
    .values({ accountId: account.id, platformPostId: comment.platformPostId })
    .onConflictDoUpdate({
      target: [posts.accountId, posts.platformPostId],
      set: { platformPostId: sql`excluded.platform_post_id` },
    })
    .returning({ id: posts.id });

  if (!post) throw new Error("post upsert returned no row");

  const parent = comment.parentCommentId
    ? sql`(select id from comments where platform_comment_id = ${comment.parentCommentId})`
    : null;
  const [row] = await tx
    .insert(comments)
    .values({
      postId: post.id,
      platformCommentId: comment.platformCommentId,
      parentId: parent,
      authorHandle: comment.authorHandle,
      authorPlatformId: comment.authorPlatformId,
      text: comment.text,
      receivedAt: new Date(comment.receivedAt),
    })
    .onConflictDoUpdate({
      target: comments.platformCommentId,
      set: { platformCommentId: sql`excluded.platform_comment_id` },
    })
    .returning({ id: comments.id });

  if (!row) throw new Error("comment upsert returned no row");

  return row.id;
}

/** Durable writes for the comment pipeline. Every method is safe to run again with the same input. */
export function commentStore(database: Database) {
  return {
    /** Stores the comment and its audit record. The first decision for a comment stands. */
    async recordDecision(comment: IncomingComment, decision: DecisionRecord): Promise<void> {
      await database.transaction(async (tx) => {
        const commentId = await ensureComment(tx, comment);

        await tx
          .insert(decisions)
          .values({ ...decision, commentId, costUsd: String(decision.costUsd) })
          .onConflictDoNothing({ target: decisions.commentId });
      });
    },

    /** Puts the comment in front of the creator, unless it already has an open hold. */
    async openHold(
      comment: IncomingComment,
      hold: { reason: HoldReason; suggestedAction?: Action; suggestedReply?: string },
    ): Promise<void> {
      await database.transaction(async (tx) => {
        const commentId = await ensureComment(tx, comment);

        // The lock makes two concurrent calls for one comment take turns, so only the first inserts.
        await tx.execute(sql`select 1 from comments where id = ${commentId} for update`);

        const [open] = await tx
          .select({ id: holds.id })
          .from(holds)
          .where(and(eq(holds.commentId, commentId), eq(holds.status, "open")));

        if (!open) await tx.insert(holds).values({ ...hold, commentId });
      });
    },
  };
}
