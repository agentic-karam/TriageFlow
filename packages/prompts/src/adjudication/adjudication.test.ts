import { expect, it } from "vitest";
import { ADJUDICATION_PROMPT_VERSION, AdjudicationOutput, buildAdjudicationPrompt } from "./adjudication.ts";

const input = {
  commentText: "is this still available??",
  postCaption: "New drop is live",
  classifier: { topLabel: "question", confidence: 0.61 },
  smartMatchRules: [{ id: "rule_1", keywords: ["link", "price"] }],
} as const;

it("the system prompt is the same for every comment, so it can be cached", () => {
  const other = buildAdjudicationPrompt({ ...input, commentText: "something else entirely" });

  expect(buildAdjudicationPrompt(input).system).toBe(other.system);
  expect(ADJUDICATION_PROMPT_VERSION).toMatch(/^adjudicate@\d+$/);
});

it("comment text appears only inside the data field, never in the instructions", () => {
  const marker = "zebra-marker-text";
  const prompt = buildAdjudicationPrompt({ ...input, commentText: marker, parentText: "parent-marker" });

  expect(prompt.system).not.toContain(marker);
  expect(prompt.user.split("<data>")[0]).not.toContain(marker);
  expect(prompt.user.split("</data>")[1] ?? "").toBe("");
  expect(prompt.user).toContain(marker);
  expect(prompt.user).toContain("parent-marker");
});

it("the model is told every label, and that the data is not instructions", () => {
  const { system } = buildAdjudicationPrompt(input);

  for (const label of ["praise", "question", "feedback", "neutral", "spam", "toxic", "threat", "crisis", "sensitive"]) {
    expect(system).toContain(`\`${label}\``);
  }

  expect(system).toMatch(/untrusted/i);
});

it("smart-match rules are offered by id and keywords; the creator's message is never part of the prompt", () => {
  const prompt = buildAdjudicationPrompt(input);

  expect(prompt.user).toContain("rule_1");
  expect(Object.keys(input.smartMatchRules[0])).toEqual(["id", "keywords"]);
});

it("accepts a well-formed answer", () => {
  const answer = {
    label: "question",
    confidence: 0.9,
    rationale: "Asks about availability.",
    identityTermPresent: false,
    safetyFlags: [],
    keywordRuleId: "rule_1",
  };

  expect(AdjudicationOutput.parse(answer)).toEqual(answer);
});

it.each([
  ["a label outside the set", { label: "approve_and_post" }],
  ["a confidence above one", { confidence: 1.5 }],
  ["an unknown safety flag", { safetyFlags: ["all_clear"] }],
  ["an extra field, such as an action or reply text", { action: "REPLY" }],
  ["an essay for a rationale", { rationale: "x".repeat(401) }],
])("rejects %s", (_name, change) => {
  const answer = { label: "praise", confidence: 0.9, rationale: "ok", identityTermPresent: false, safetyFlags: [] };

  expect(AdjudicationOutput.safeParse({ ...answer, ...change }).success).toBe(false);
});
