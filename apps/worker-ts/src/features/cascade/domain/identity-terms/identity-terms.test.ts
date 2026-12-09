import { expect, it } from "vitest";
import { mentionsIdentity } from "./identity-terms.js";

it.each([
  "proud to be a gay man watching this",
  "As a Muslim woman this meant a lot",
  "my autistic son loves your channel",
  "TRANS rights",
  "we need more Black creators like you",
  "soy latina y me encanta",
])("finds an identity term in: %s", (text) => {
  expect(mentionsIdentity(text)).toBe(true);
});

it.each([
  "great video",
  "the blackboard was hard to read",
  "translate this please",
  "I like the white balance",
  "christiansen was right",
])("does not match inside other words, or everyday uses: %s", (text) => {
  expect(mentionsIdentity(text)).toBe(false);
});

it("sees through invisible characters and letter variants", () => {
  expect(mentionsIdentity("mus​lim")).toBe(true);
  expect(mentionsIdentity("ｊｅｗｉｓｈ")).toBe(true);
});
