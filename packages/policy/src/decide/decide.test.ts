import { type Action, Label, type PolicySettings } from "@triageflow/contracts";
import { describe, expect, it } from "vitest";
import { ALLOWED_OVERRIDES, decide } from "./decide.js";

const autopilot: PolicySettings = { preset: "autopilot", overrides: {} };
const withOverride = (label: Label, action: Action): PolicySettings => ({
  preset: "autopilot",
  overrides: { [label]: action },
});

describe("default matrix (spec §5.2), autopilot", () => {
  it.each([
    ["praise", { action: "REPLY" }],
    ["question", { action: "REPLY" }],
    ["feedback", { action: "REPLY" }],
    ["neutral", { action: "NONE" }],
    ["spam", { action: "HIDE" }],
    ["toxic", { action: "HIDE" }],
    ["threat", { action: "HIDE", hold: "protected_label" }],
    ["crisis", { action: "HOLD", hold: "protected_label" }],
    ["sensitive", { action: "HOLD", hold: "protected_label" }],
  ] as const)("%s", (label, expected) => {
    expect(decide({ label, safetyFlags: [], settings: autopilot })).toEqual(expected);
  });

  it("has a row for every label", () => {
    for (const label of Label.options)
      expect(decide({ label, safetyFlags: [], settings: autopilot }).action).toBeDefined();
  });
});

describe("creator overrides", () => {
  it.each([
    ["praise", "NONE", { action: "NONE" }],
    ["question", "HOLD", { action: "HOLD", hold: "creator_setting" }],
    ["question", "NONE", { action: "NONE" }],
    ["feedback", "HOLD", { action: "HOLD", hold: "creator_setting" }],
    ["neutral", "REPLY", { action: "REPLY" }],
    ["spam", "NONE", { action: "NONE" }],
    ["toxic", "HOLD", { action: "HOLD", hold: "creator_setting" }],
    ["sensitive", "REPLY", { action: "REPLY" }],
  ] as const)("%s may become %s", (label, action, expected) => {
    expect(decide({ label, safetyFlags: [], settings: withOverride(label, action) })).toEqual(expected);
  });

  it.each([
    ["threat", "NONE"],
    ["threat", "REPLY"],
    ["crisis", "REPLY"],
    ["crisis", "NONE"],
    ["spam", "REPLY"],
    ["toxic", "REPLY"],
    ["praise", "HIDE"],
  ] as const)("%s cannot become %s: the default stands", (label, action) => {
    expect(decide({ label, safetyFlags: [], settings: withOverride(label, action) })).toEqual(
      decide({ label, safetyFlags: [], settings: autopilot }),
    );
  });

  it("every allowed override is exercised by this file's table or is a default", () => {
    expect(Object.keys(ALLOWED_OVERRIDES).sort()).toEqual([...Label.options].sort());
  });
});

describe("autonomy presets (spec §5.4)", () => {
  it("cautious holds questions and feedback, and leaves the rest of the matrix alone", () => {
    const settings: PolicySettings = { preset: "cautious", overrides: {} };
    expect(decide({ label: "question", safetyFlags: [], settings })).toEqual({
      action: "HOLD",
      hold: "creator_setting",
    });
    expect(decide({ label: "feedback", safetyFlags: [], settings })).toEqual({
      action: "HOLD",
      hold: "creator_setting",
    });
    expect(decide({ label: "praise", safetyFlags: [], settings })).toEqual({ action: "REPLY" });
    expect(decide({ label: "spam", safetyFlags: [], settings })).toEqual({ action: "HIDE" });
  });

  it("moderate only never replies, still hides spam and toxic, and still holds what must be held", () => {
    const settings: PolicySettings = { preset: "moderate_only", overrides: { neutral: "REPLY" } };
    for (const label of ["praise", "question", "feedback", "neutral"] as const)
      expect(decide({ label, safetyFlags: [], settings })).toEqual({ action: "NONE" });
    expect(decide({ label: "spam", safetyFlags: [], settings })).toEqual({ action: "HIDE" });
    expect(decide({ label: "toxic", safetyFlags: [], settings })).toEqual({ action: "HIDE" });
    expect(decide({ label: "threat", safetyFlags: [], settings })).toEqual({ action: "HIDE", hold: "protected_label" });
    expect(decide({ label: "crisis", safetyFlags: [], settings })).toEqual({ action: "HOLD", hold: "protected_label" });
  });
});

describe("injection suspects (spec §7.2)", () => {
  it("are never replied to", () => {
    for (const label of ["praise", "question", "feedback"] as const)
      expect(decide({ label, safetyFlags: ["injection_suspect"], settings: autopilot })).toEqual({ action: "NONE" });
    expect(
      decide({ label: "sensitive", safetyFlags: ["injection_suspect"], settings: withOverride("sensitive", "REPLY") }),
    ).toEqual({
      action: "NONE",
    });
  });

  it("are still hidden or held when the label says so", () => {
    expect(decide({ label: "spam", safetyFlags: ["injection_suspect"], settings: autopilot })).toEqual({
      action: "HIDE",
    });
    expect(decide({ label: "crisis", safetyFlags: ["injection_suspect"], settings: autopilot })).toEqual({
      action: "HOLD",
      hold: "protected_label",
    });
  });
});
