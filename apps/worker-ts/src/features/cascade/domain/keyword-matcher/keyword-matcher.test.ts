import { describe, expect, it } from "vitest";
import { type KeywordRuleForMatching, matchKeywordRule } from "./keyword-matcher.js";

const rule = (id: string, keywords: string[], over: Partial<KeywordRuleForMatching> = {}): KeywordRuleForMatching => ({
  id,
  keywords,
  postIds: [],
  enabled: true,
  ...over,
});
const at = { postId: "p1", now: new Date("2026-12-07T12:00:00Z") };
const match = (text: string, rules: KeywordRuleForMatching[]) => matchKeywordRule(text, rules, at);

describe("matchKeywordRule", () => {
  it.each([
    ["exact word", "link", "link"],
    ["different case", "LINK please", "link"],
    ["surrounded by punctuation and emoji", "🔥link!!! 🙏", "link"],
    ["accents ignored both ways", "quiero el códìgo", "codigo"],
    ["a phrase", "can you send the  price list?", "price list"],
    ["hidden with zero-width characters", "li​nk", "link"],
    ["fullwidth letters", "ＬＩＮＫ", "link"],
    ["a script without spaces matches inside the sentence", "请发我链接谢谢", "链接"],
  ])("matches: %s", (_, text, keyword) => {
    expect(match(text, [rule("r1", [keyword])])).toBe("r1");
  });

  it.each([
    ["the keyword inside a longer word", "blinking", "link"],
    ["the keyword joined to digits", "link2", "link"],
    ["no keyword at all", "great video", "link"],
  ])("does not match: %s", (_, text, keyword) => {
    expect(match(text, [rule("r1", [keyword])])).toBeUndefined();
  });

  it("a rule scoped to this post beats an account-wide rule", () => {
    const rules = [rule("wide", ["link"]), rule("scoped", ["link"], { postIds: ["p1"] })];

    expect(match("link", rules)).toBe("scoped");
  });

  it("a rule scoped to another post does not apply", () => {
    expect(match("link", [rule("other", ["link"], { postIds: ["p2"] })])).toBeUndefined();
  });

  it("at the same scope the longest keyword wins, whatever the order of the rules", () => {
    const rules = [rule("short", ["price"]), rule("long", ["price list"])];

    expect(match("send the price list", rules)).toBe("long");
    expect(match("send the price list", [...rules].reverse())).toBe("long");
  });

  it("disabled rules and rules outside their active window are ignored", () => {
    expect(match("link", [rule("off", ["link"], { enabled: false })])).toBeUndefined();
    expect(match("link", [rule("later", ["link"], { activeFrom: new Date("2026-12-08T00:00:00Z") })])).toBeUndefined();
    expect(match("link", [rule("ended", ["link"], { activeUntil: new Date("2026-12-07T11:59:00Z") })])).toBeUndefined();
    expect(match("link", [rule("now", ["link"], { activeFrom: new Date("2026-12-07T00:00:00Z") })])).toBe("now");
  });

  it("an empty keyword never matches", () => {
    expect(match("anything", [rule("r1", ["", "  "])])).toBeUndefined();
  });
});
