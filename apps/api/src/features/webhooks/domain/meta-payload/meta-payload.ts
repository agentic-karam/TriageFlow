import { IncomingComment } from "@triageflow/contracts";
import { z } from "zod";

// Only the fields we use. Meta sends more, and unknown fields are ignored.
const InstagramComment = z.object({
  id: z.string(),
  text: z.string(),
  from: z.object({ id: z.string(), username: z.string() }),
  media: z.object({ id: z.string() }),
  parent_id: z.string().optional(),
});
const FacebookComment = z.object({
  item: z.literal("comment"),
  verb: z.literal("add"),
  comment_id: z.string(),
  post_id: z.string(),
  parent_id: z.string().optional(),
  message: z.string(),
  from: z.object({ id: z.string(), name: z.string() }),
});
const Envelope = z.object({
  object: z.enum(["instagram", "page"]),
  entry: z.array(
    z.object({ id: z.string(), changes: z.array(z.object({ field: z.string(), value: z.unknown() })).default([]) }),
  ),
});

/**
 * Turns a verified webhook body into comments. Anything it does not recognise is dropped, never thrown:
 * Meta retries on errors, and one odd event must not block the rest.
 */
export function commentsFromWebhook(payload: unknown, receivedAt: string): IncomingComment[] {
  const envelope = Envelope.safeParse(payload);
  if (!envelope.success) return [];
  const comments: unknown[] = [];
  for (const entry of envelope.data.entry) {
    for (const change of entry.changes) {
      if (envelope.data.object === "instagram" && change.field === "comments") {
        const c = InstagramComment.safeParse(change.value);
        if (c.success)
          comments.push({
            platform: "instagram",
            platformCommentId: c.data.id,
            platformPostId: c.data.media.id,
            ...(c.data.parent_id ? { parentCommentId: c.data.parent_id } : {}),
            accountId: entry.id,
            authorPlatformId: c.data.from.id,
            authorHandle: c.data.from.username,
            text: c.data.text,
            receivedAt,
          });
      } else if (envelope.data.object === "page" && change.field === "feed") {
        const c = FacebookComment.safeParse(change.value);
        // On Facebook a top-level comment's parent_id is the post itself; only a different id is a parent comment.
        if (c.success)
          comments.push({
            platform: "facebook",
            platformCommentId: c.data.comment_id,
            platformPostId: c.data.post_id,
            ...(c.data.parent_id && c.data.parent_id !== c.data.post_id ? { parentCommentId: c.data.parent_id } : {}),
            accountId: entry.id,
            authorPlatformId: c.data.from.id,
            authorHandle: c.data.from.name,
            text: c.data.message,
            receivedAt,
          });
      }
    }
  }
  return comments.flatMap((c) => {
    const parsed = IncomingComment.safeParse(c);
    return parsed.success ? [parsed.data] : [];
  });
}
