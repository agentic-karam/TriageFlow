import { z } from "zod";

/** The one thing the policy engine decides to do with a comment (spec §5.1). */
export const Action = z.enum(["REPLY", "HIDE", "NONE", "HOLD"]);

export type Action = z.infer<typeof Action>;

/** Where a reply's text came from: the reply agent, or the creator's stored keyword message (spec §4.6). */
export const ReplySource = z.enum(["generated", "keyword"]);

export type ReplySource = z.infer<typeof ReplySource>;

/** What became of a reply on the platform (spec §12 `replies`). */
export const ReplyStatus = z.enum(["posted", "held", "deleted", "failed"]);

export type ReplyStatus = z.infer<typeof ReplyStatus>;
