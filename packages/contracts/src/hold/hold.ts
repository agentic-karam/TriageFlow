import { z } from "zod";
import { Action } from "../action/action.ts";

/** The complete list of reasons a comment waits for a person (spec §5.3). Adding one requires an ADR. */
export const HoldReason = z.enum([
  "protected_label", // threat, crisis, or sensitive
  "account_penalty", // block, restrict, report are never automatic
  "integrity_check_failed", // outbound integrity check (spec §7.3)
  "creator_setting", // the creator set this label to HOLD
  "cannot_answer", // the reply agent would have to invent an answer
]);

export type HoldReason = z.infer<typeof HoldReason>;

export const HoldStatus = z.enum(["open", "resolved", "expired"]);

export type HoldStatus = z.infer<typeof HoldStatus>;

/** An item in the "Needs you" queue (spec §12 `holds`). */
export const Hold = z
  .object({
    id: z.string().min(1),
    commentId: z.string().min(1),
    reason: HoldReason,
    suggestedAction: Action.optional(),
    suggestedReply: z.string().min(1).optional(),
    status: HoldStatus,
    resolvedBy: z.string().min(1).optional(),
    resolvedAt: z.iso.datetime().optional(),
    createdAt: z.iso.datetime(),
  })
  .refine((h) => (h.status === "resolved") === (h.resolvedBy !== undefined && h.resolvedAt !== undefined), {
    path: ["resolvedBy"],
    message: "resolvedBy and resolvedAt are set exactly when the hold is resolved",
  });

export type Hold = z.infer<typeof Hold>;
