import { describe, expect, it } from "vitest";
import { type RulesInput, rulesTier } from "./rules-tier.js";

const base: RulesInput = {
  text: "what time does the stream start?",
  authorPlatformId: "u_1",
  creatorPlatformId: "creator",
  blocklist: [],
  allowlist: [],
  duplicateCount: 0,
};
const run = (over: Partial<RulesInput>) => rulesTier({ ...base, ...over });

describe("rulesTier", () => {
  it("leaves an ordinary question for the classifier", () => {
    expect(run({})).toEqual({ outcome: "unresolved" });
  });

  it("skips the creator's own comments entirely", () => {
    expect(run({ authorPlatformId: "creator", text: "bit.ly/x free crypto" })).toEqual({ outcome: "skip" });
  });

  it.each([
    [
      "a blocklisted phrase, ignoring case and accents",
      { text: "Buy FOLLOWÉRS now", blocklist: ["buy followers"] },
      "blocklist",
    ],
    ["a blocklisted user", { blocklist: ["user:u_1"] }, "blocklist"],
    ["a link shortener", { text: "check this bit.ly/3xYz" }, "link_shortener"],
    ["a shortener hidden with zero-width characters", { text: "see b​it.ly/abc" }, "link_shortener"],
    ["a repeated-character flood", { text: "aaaaaaaaaaaaaaaaaaaa" }, "character_flood"],
    ["a crypto giveaway template", { text: "Send 1 ETH to this wallet and get 2 back!" }, "scam_template"],
    [
      "a giveaway winner template",
      { text: "Congratulations you have been selected as our giveaway winner, DM to claim" },
      "scam_template",
    ],
    ["the same text across many comments", { text: "nice", duplicateCount: 5 }, "duplicate_flood"],
  ])("resolves spam: %s", (_, over, rule) => {
    expect(run(over)).toEqual({ outcome: "resolved", label: "spam", rule });
  });

  it("does not treat a blocklisted word inside another word as a hit", () => {
    expect(run({ text: "I love classic cars", blocklist: ["ass"] })).toEqual({ outcome: "unresolved" });
  });

  it("an allowlisted author is never marked spam by rules", () => {
    expect(run({ text: "my new video bit.ly/abc", allowlist: ["user:u_1"] })).toEqual({ outcome: "unresolved" });
  });

  it("the blocklist still applies to an allowlisted author", () => {
    expect(run({ text: "buy followers", allowlist: ["user:u_1"], blocklist: ["buy followers"] }).outcome).toBe(
      "resolved",
    );
  });

  it.each([
    ["emoji only", "🔥🔥😍", "neutral", "emoji_only"],
    ["single-word praise", "Amazing!!", "praise", "single_word_praise"],
    ["single-word praise in another script form", "ＬＯＶＥ", "praise", "single_word_praise"],
  ])("resolves trivially benign comments: %s", (_, text, label, rule) => {
    expect(run({ text })).toEqual({ outcome: "resolved", label, rule });
  });

  it("does not resolve a word that only contains a praise word", () => {
    expect(run({ text: "lovebombing" })).toEqual({ outcome: "unresolved" });
  });
});
