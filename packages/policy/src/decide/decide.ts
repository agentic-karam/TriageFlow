import type { Action, HoldReason, Label, PolicySettings, SafetyFlag } from "@triageflow/contracts";

/** What the engine is told. It never receives comment text (spec §7.1). */
export type PolicyInput = {
  label: Label;
  safetyFlags: readonly SafetyFlag[];
  settings: PolicySettings;
};

/** Exactly one action. `hold` is set when a person must look: on its own action, or beside a HIDE for a threat. */
export type PolicyDecision = { action: Action; hold?: HoldReason };

// Spec §5.2, default column.
const DEFAULTS: Record<Label, Action> = {
  praise: "REPLY",
  question: "REPLY",
  feedback: "REPLY",
  neutral: "NONE",
  spam: "HIDE",
  toxic: "HIDE",
  threat: "HIDE",
  crisis: "HOLD",
  sensitive: "HOLD",
};

/** Spec §5.2, "Creator can change to" column. Anything else is ignored and the default stands. */
export const ALLOWED_OVERRIDES: Record<Label, readonly Action[]> = {
  praise: ["NONE"],
  question: ["HOLD", "NONE"],
  feedback: ["HOLD", "NONE"],
  neutral: ["REPLY"],
  spam: ["NONE"],
  toxic: ["NONE", "HOLD"],
  threat: [],
  crisis: [],
  sensitive: ["REPLY"],
};

const PROTECTED: readonly Label[] = ["threat", "crisis", "sensitive"];

function chosenAction(label: Label, settings: PolicySettings): Action {
  const override = settings.overrides[label];
  const action = override && ALLOWED_OVERRIDES[label].includes(override) ? override : DEFAULTS[label];
  if (settings.preset === "cautious" && (label === "question" || label === "feedback") && action === "REPLY")
    return "HOLD";
  if (settings.preset === "moderate_only" && action === "REPLY") return "NONE";
  return action;
}

export function decide({ label, safetyFlags, settings }: PolicyInput): PolicyDecision {
  let action = chosenAction(label, settings);
  // A comment suspected of carrying instructions never gets a generated reply (spec §7.2).
  if (action === "REPLY" && safetyFlags.includes("injection_suspect")) action = "NONE";

  if (label === "threat") return { action, hold: "protected_label" };
  if (action === "HOLD") return { action, hold: PROTECTED.includes(label) ? "protected_label" : "creator_setting" };
  return { action };
}
