#!/usr/bin/env node
// Page-level accessibility check in a real browser (ADR-0022): axe's WCAG 2.1 A and AA rules, including colour
// contrast, on each URL in light and dark, at desktop and 320 px wide, with reduced motion on and off.
// Usage: a11y-check.mjs [--shots <dir>] <url>...
// shortcut: Playwright is loaded from wherever it is installed; add it as a dependency with the e2e workflow (ticket 30).
import { mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axeSource = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const args = process.argv.slice(2);
const shots = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : undefined;
const urls = args.filter((a) => a.startsWith("http"));

if (shots) mkdirSync(shots, { recursive: true });

const browser = await chromium.launch();

let failures = 0;

for (const url of urls) {
  for (const theme of ["light", "dark"]) {
    for (const [width, height] of [
      [1280, 800],
      [320, 640],
    ]) {
      for (const reducedMotion of ["no-preference", "reduce"]) {
        const context = await browser.newContext({
          viewport: { width, height },
          reducedMotion,
          deviceScaleFactor: shots ? 2 : 1,
        });

        await context.addInitScript((value) => localStorage.setItem("theme", value), theme);

        const page = await context.newPage();

        await page.goto(url, { waitUntil: "networkidle" });
        await page.addScriptTag({ content: axeSource });

        const violations = await page.evaluate(async () => {
          const result = await window.axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
          });

          return result.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].html.slice(0, 120)}`);
        });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        const label = `${new URL(url).pathname} ${theme} ${width}px motion=${reducedMotion}`;

        if (overflow) violations.push("reflow: the page scrolls horizontally at this width (WCAG 1.4.10)");

        if (violations.length) {
          failures += violations.length;
          console.error(`FAIL ${label}\n  ${violations.join("\n  ")}`);
        } else console.log(`ok   ${label}`);

        if (shots && reducedMotion === "no-preference") {
          const name = `${new URL(url).pathname.replaceAll("/", "_").replace(/^_/, "") || "home"}-${theme}-${width}.png`;

          await page.screenshot({ path: `${shots}/${name}`, fullPage: width === 320 });
        }

        await context.close();
      }
    }
  }
}

await browser.close();

if (failures) {
  console.error(`a11y-check: ${failures} problems`);
  process.exit(1);
}

console.log("a11y-check: no WCAG 2.1 A or AA violations found by axe, and no horizontal scrolling");
