import { z } from "zod";

/** One setting, three positions (spec §5.4). */
export const AutonomyPreset = z.enum(["autopilot", "cautious", "moderate_only"]);

export type AutonomyPreset = z.infer<typeof AutonomyPreset>;
