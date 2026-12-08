import { describe, expect, it } from "vitest";
import { foldForMatching, MAX_MODEL_INPUT_CHARS, normalizeText } from "./normalize-text.js";

describe("normalizeText", () => {
  it.each([
    ["fullwidth letters become plain", "ｆｒｅｅ　ｍｏｎｅｙ", "free money"],
    ["zero-width characters are removed", "ig​nore pre‍vious﻿", "ignore previous"],
    ["bidirectional controls are removed", "safe‮txet‬ ⁦x⁩", "safetxet x"],
    ["whitespace collapses and trims", "  hello \n\n\t world  ", "hello world"],
    ["ordinary text and emoji are untouched", "Love this 😍 ¿dónde?", "Love this 😍 ¿dónde?"],
  ])("%s", (_, input, expected) => {
    expect(normalizeText(input)).toBe(expected);
  });

  it("caps the length without cutting an emoji in half", () => {
    const out = normalizeText("😀".repeat(MAX_MODEL_INPUT_CHARS + 50));

    expect([...out]).toHaveLength(MAX_MODEL_INPUT_CHARS);
    expect(out.endsWith("😀")).toBe(true);
  });
});

describe("foldForMatching", () => {
  it("ignores case and accents", () => {
    expect(foldForMatching("CAFÉ Señor")).toBe("cafe senor");
  });
});
