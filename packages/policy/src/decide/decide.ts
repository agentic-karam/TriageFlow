import type { Action, HoldReason, Label, PolicySettings, ReplySource, SafetyFlag } from "@triageflow/contracts";

/** What the engine is told. It never receives comment text (spec §7.1). */
export type PolicyInput = {
  label: Label;
  safetyFlags: readonly SafetyFlag[];
  settings: PolicySettings;
  /** The keyword rule matched by the rules tier or selected by the adjudicator: an id, never text (ADR-0021). */
  keywordRuleId?: string;
  /** The account's enabled rule ids; an id outside this list is ignored. */
  enabledKeywordRuleIds?: readonly string[];
};

/** Exactly one action. `hold` is set when a person must look: on its own action, or beside a HIDE for a threat. */
export type PolicyDecision = { action: Action; hold?: HoldReason; replySource?: ReplySource; keywordRuleId?: string };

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

export function decide({
  label,
  safetyFlags,
  settings,
  keywordRuleId,
  enabledKeywordRuleIds,
}: PolicyInput): PolicyDecision {
  let action = chosenAction(label, settings);

  if (label === "threat") return { action, hold: "protected_label" };
  if (action === "HOLD" && PROTECTED.includes(label)) return { action, hold: "protected_label" };
  if (action === "HIDE") return { action };

  // The creator's own stored message: it outranks their preset and softer overrides, and an injected
  // comment cannot change it, so the injection rule below does not apply to it.
  if (keywordRuleId !== undefined && enabledKeywordRuleIds?.includes(keywordRuleId))
    return { action: "REPLY", replySource: "keyword", keywordRuleId };

  // A comment suspected of carrying instructions never gets a generated reply (spec §7.2).
  if (action === "REPLY" && safetyFlags.includes("injection_suspect")) action = "NONE";

  if (action === "HOLD") return { action, hold: "creator_setting" };
  if (action === "REPLY") return { action, replySource: "generated" };

  return { action };
}
