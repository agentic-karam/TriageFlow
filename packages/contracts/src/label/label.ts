import { z } from "zod";

/** What a comment is, in the order of the default matrix (spec §5.2). */
export const Label = z.enum([
  "praise",
  "question",
  "feedback",
  "neutral",
  "spam",
  "toxic",
  "threat",
  "crisis",
  "sensitive",
]);

export type Label = z.infer<typeof Label>;
