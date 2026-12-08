import { IncomingComment } from "@triageflow/contracts";
import { z } from "zod";

// Shapes checked against Meta's documentation on 2026-12-07 (spec §11.6). Only the fields we use; the rest are ignored.
// Instagram: the comment id is documented as `id` in the webhooks reference and as `comment_id` in the
// Facebook Login example, so either is accepted. `text` is absent when the comment has no text.
const InstagramComment = z.object({
  id: z.string().optional(),
  comment_id: z.string().optional(),
  text: z.string().optional(),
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
    z.object({
      id: z.string(),
      // With Facebook Login the updates are in `changes`; with Business Login for Instagram, `field` and `value` sit on the entry.
      changes: z.array(z.object({ field: z.string(), value: z.unknown() })).default([]),
      field: z.string().optional(),
      value: z.unknown().optional(),
    }),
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
    const changes = entry.field ? [...entry.changes, { field: entry.field, value: entry.value }] : entry.changes;

    for (const change of changes) {
      if (envelope.data.object === "instagram" && change.field === "comments") {
        const c = InstagramComment.safeParse(change.value);

        if (c.success)
          comments.push({
            platform: "instagram",
            platformCommentId: c.data.id ?? c.data.comment_id,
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
