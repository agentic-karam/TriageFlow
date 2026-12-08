import { z } from "zod";

/** A creator-defined instant reply (spec §4.6, ADR-0021). `messages` are sent exactly as stored. */
export const KeywordRule = z
  .object({
    id: z.string().min(1),
    accountId: z.string().min(1),
    keywords: z.array(z.string().trim().min(1).max(80)).min(1).max(20),
    messages: z.array(z.string().trim().min(1).max(2000)).min(1).max(5),
    /** Empty means the whole account. */
    postIds: z.array(z.string().min(1)),
    smartMatch: z.boolean(),
    cooldownHours: z.number().int().min(0).max(720),
    activeFrom: z.iso.datetime().optional(),
    activeUntil: z.iso.datetime().optional(),
    enabled: z.boolean(),
  })
  .refine((r) => !r.activeFrom || !r.activeUntil || r.activeFrom < r.activeUntil, {
    path: ["activeUntil"],
    message: "activeUntil must be after activeFrom",
  });

export type KeywordRule = z.infer<typeof KeywordRule>;
