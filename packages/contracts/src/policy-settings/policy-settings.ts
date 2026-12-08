import { z } from "zod";
import { Action } from "../action/action.js";
import { AutonomyPreset } from "../autonomy-preset/autonomy-preset.js";
import { Label } from "../label/label.js";

/** Flags raised about a comment by the tiers that read it. The policy engine sees these, never the text. */
export const SafetyFlag = z.enum(["injection_suspect"]);

export type SafetyFlag = z.infer<typeof SafetyFlag>;

/** What a creator has changed from the default matrix (spec §5.2), stored in `policy_settings.matrix_json`. */
export const PolicySettings = z.object({
  preset: AutonomyPreset,
  overrides: z.partialRecord(Label, Action),
});

export type PolicySettings = z.infer<typeof PolicySettings>;
