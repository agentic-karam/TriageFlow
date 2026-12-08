import { z } from "zod";
import { Action, ReplySource } from "../action/action.js";
import { Label } from "../label/label.js";

/** What settled the outcome: a cascade tier (spec §4), or a creator keyword rule (spec §4.6). */
export const Tier = z.enum(["rules", "keyword", "classifier", "llm"]);

export type Tier = z.infer<typeof Tier>;

/** The audit record: one per comment (spec §12 `decisions`). It never carries comment text. */
export const Decision = z
  .object({
    commentId: z.string().min(1),
    tierResolved: Tier,
    label: Label,
    confidence: z.number().min(0).max(1),
    action: Action,
    replySource: ReplySource.optional(),
    modelVersion: z.string().min(1).optional(),
    promptVersion: z.string().min(1).optional(),
    policyVersion: z.string().min(1),
    llmCalls: z.number().int().nonnegative(),
    costUsd: z.number().nonnegative(),
    latencyMs: z.number().int().nonnegative(),
    createdAt: z.iso.datetime(),
  })
  .refine((d) => (d.action === "REPLY") === (d.replySource !== undefined), {
    path: ["replySource"],
    message: "replySource is set exactly when the action is REPLY",
  });

export type Decision = z.infer<typeof Decision>;
