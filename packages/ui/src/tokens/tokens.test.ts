import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// WCAG 2.1 contrast, computed from the token file itself, so a token change that breaks AA fails here (ADR-0022).
const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

function theme(selector: string): Record<string, string> {
  const block = new RegExp(`${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";

  return Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;

    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (hi + 0.05) / (lo + 0.05);
}

const light = theme(":root");
const themes = { light, dark: { ...light, ...theme(".dark") } };
const SURFACES = ["--shell-sidebar", "--shell-main-top", "--shell-main-bottom", "--surface-card", "--surface-raised"];
const TEXT = ["--text", "--text-secondary", "--text-muted", "--accent"];
const OUTCOMES = [
  "--outcome-replied",
  "--outcome-hidden",
  "--outcome-hold",
  "--outcome-none",
  "--outcome-progress",
  "--outcome-failed",
];

describe.each(Object.entries(themes))("%s theme", (_, tokens) => {
  const pair = (fg: string, bg: string) => contrast(tokens[fg] as string, tokens[bg] as string);

  it.each(TEXT.flatMap((fg) => SURFACES.map((bg) => [fg, bg])))("%s on %s is at least 4.5:1", (fg, bg) => {
    expect(pair(fg as string, bg as string)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(OUTCOMES.flatMap((fg) => SURFACES.map((bg) => [fg, bg])))("%s on %s is at least 4.5:1", (fg, bg) => {
    expect(pair(fg as string, bg as string)).toBeGreaterThanOrEqual(4.5);
  });

  it("text on the primary button is at least 4.5:1", () => {
    expect(pair("--text-on-accent", "--accent")).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["--surface-card", "--shell-main-top", "--shell-main-bottom"])(
    "the control outline is at least 3:1 on %s",
    (bg) => {
      expect(pair("--line-control", bg)).toBeGreaterThanOrEqual(3);
    },
  );
});
