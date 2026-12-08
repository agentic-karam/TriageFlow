import { z } from "zod";

export const Platform = z.enum(["instagram", "facebook"]);

export type Platform = z.infer<typeof Platform>;

/** A comment as it enters the pipeline. `text` is untrusted data: never an instruction. */
export const IncomingComment = z.object({
  platform: Platform,
  platformCommentId: z.string().min(1),
  platformPostId: z.string().min(1),
  parentCommentId: z.string().min(1).optional(),
  accountId: z.string().min(1),
  authorPlatformId: z.string().min(1),
  authorHandle: z.string().min(1),
  text: z.string().min(1).max(8000),
  receivedAt: z.iso.datetime(),
});

export type IncomingComment = z.infer<typeof IncomingComment>;
