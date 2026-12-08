import { describe, expect, it } from "vitest";
import { Action, Decision, Hold, HoldReason, Label } from "../index.js";

const decision = {
  commentId: "c_1",
  tierResolved: "classifier",
  label: "question",
  confidence: 0.93,
  action: "REPLY",
  replySource: "generated",
  modelVersion: "clf-1",
  policyVersion: "p-1",
  llmCalls: 0,
  costUsd: 0,
  latencyMs: 12,
  createdAt: "2026-12-07T10:00:00Z",
};

describe("Decision", () => {
  it("accepts a decision resolved by the classifier", () => {
    expect(Decision.parse(decision).action).toBe("REPLY");
  });

  it("has exactly the labels and actions of spec §5", () => {
    expect(Label.options).toEqual([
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
    expect(Action.options).toEqual(["REPLY", "HIDE", "NONE", "HOLD"]);
  });

  it("rejects confidence outside 0..1 and unknown labels", () => {
    expect(Decision.safeParse({ ...decision, confidence: 1.2 }).success).toBe(false);
    expect(Decision.safeParse({ ...decision, label: "angry" }).success).toBe(false);
  });

  it("requires a reply source when, and only when, the action is REPLY", () => {
    const { replySource: _, ...withoutSource } = decision;

    expect(Decision.safeParse(withoutSource).success).toBe(false);
    expect(Decision.safeParse({ ...decision, action: "HIDE" }).success).toBe(false);
    expect(Decision.safeParse({ ...withoutSource, action: "HIDE" }).success).toBe(true);
  });
});

describe("Hold", () => {
  it("has exactly the five reasons of spec §5.3", () => {
    expect(HoldReason.options).toHaveLength(5);
  });

  it("an open hold has no resolver; a resolved hold needs one", () => {
    const hold = {
      id: "h_1",
      commentId: "c_1",
      reason: "protected_label",
      status: "open",
      createdAt: "2026-12-07T10:00:00Z",
    };

    expect(Hold.safeParse(hold).success).toBe(true);
    expect(Hold.safeParse({ ...hold, status: "resolved" }).success).toBe(false);
    expect(
      Hold.safeParse({ ...hold, status: "resolved", resolvedBy: "u_1", resolvedAt: "2026-12-07T11:00:00Z" }).success,
    ).toBe(true);
  });
});
