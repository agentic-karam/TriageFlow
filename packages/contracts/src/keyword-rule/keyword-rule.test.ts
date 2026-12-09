import { expect, it } from "vitest";
import { KeywordRule } from "../index.ts";

const rule = {
  id: "k_1",
  accountId: "a_1",
  keywords: ["link"],
  messages: ["Here it is: https://example.test/guide"],
  postIds: [],
  smartMatch: false,
  cooldownHours: 24,
  enabled: true,
};

it("accepts a rule and trims its keywords", () => {
  expect(KeywordRule.parse({ ...rule, keywords: ["  link "] }).keywords).toEqual(["link"]);
});

it.each([
  ["no keywords", { keywords: [] }],
  ["a blank keyword", { keywords: ["   "] }],
  ["no message", { messages: [] }],
  ["more than five message variants", { messages: ["1", "2", "3", "4", "5", "6"] }],
  ["a window that ends before it starts", { activeFrom: "2026-12-08T00:00:00Z", activeUntil: "2026-12-07T00:00:00Z" }],
])("rejects %s", (_, over) => {
  expect(KeywordRule.safeParse({ ...rule, ...over }).success).toBe(false);
});
