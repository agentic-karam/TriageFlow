#!/usr/bin/env node
// The core dashboard flows using the keyboard only (ADR-0022): skip link, navigation, resolving a hold,
// and creating a keyword rule including its error path. Usage: keyboard-flow.mjs <base url> [--video <dir>]
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [base, flag, videoDir] = process.argv.slice(2);
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  ...(flag === "--video" ? { recordVideo: { dir: videoDir, size: { width: 1280, height: 800 } } } : {}),
});

await context.addInitScript(() => localStorage.setItem("theme", "dark"));

const page = await context.newPage();
const steps = [];
const focusedName = () =>
  page.evaluate(() =>
    (document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent ?? "").trim(),
  );

async function tabTo(pattern) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab");

    if (pattern.test(await focusedName())) return;
  }

  throw new Error(`could not reach ${pattern} with the Tab key`);
}

async function step(name, run) {
  await run();
  steps.push(name);
  console.log(`ok   ${name}`);
  await page.waitForTimeout(flag === "--video" ? 700 : 0);
}

try {
  await page.goto(`${base}/overview`, { waitUntil: "networkidle" });

  await step("the first Tab stop is the skip link, and it moves focus to the main content", async () => {
    await page.keyboard.press("Tab");

    if (!/Skip to main content/.test(await focusedName())) throw new Error("the skip link is not the first stop");

    await page.keyboard.press("Enter");

    if ((await page.evaluate(() => document.activeElement?.id)) !== "main")
      throw new Error("focus did not move to main");
  });

  await step("the Needs you page is reachable from the navigation", async () => {
    await page.goto(`${base}/overview`, { waitUntil: "networkidle" });
    await tabTo(/^Needs you/);
    await page.keyboard.press("Enter");
    await page.waitForURL("**/needs-you");
    await page.getByRole("heading", { level: 1, name: "Needs you" }).waitFor();
  });

  await step("a held reply is approved with Enter, leaves the queue, and the result is announced", async () => {
    await page.getByRole("article").first().waitFor();

    const before = await page.getByRole("article").count();

    await tabTo(/^Approve and send/);
    await page.keyboard.press("Enter");
    await page.getByRole("status").filter({ hasText: "Reply approved and sent." }).waitFor();

    if ((await page.getByRole("article").count()) !== before - 1) throw new Error("the hold did not leave the queue");
  });

  await step("an empty keyword rule is refused: focus lands on the field and the error is read with it", async () => {
    await page.goto(`${base}/keywords`, { waitUntil: "networkidle" });
    await tabTo(/^Save rule$/);
    await page.keyboard.press("Enter");

    const described = await page.evaluate(() => {
      const field = document.activeElement;

      return [
        field?.getAttribute("name"),
        field?.getAttribute("aria-invalid"),
        (field?.getAttribute("aria-describedby") ?? "")
          .split(" ")
          .map((id) => document.getElementById(id)?.textContent)
          .join(" | "),
      ];
    });

    if (described[0] !== "keywords" || described[1] !== "true" || !/Enter at least one keyword/.test(described[2]))
      throw new Error(`unexpected focus or error: ${described}`);
  });

  await step("a keyword rule is created by typing and pressing Enter, and appears in the list", async () => {
    await page.keyboard.type("guide, pdf");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Here is the guide: https://shop.example.com/guide");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.getByRole("status").filter({ hasText: "saved and switched on" }).waitFor();
    await page.getByRole("switch", { name: "Rule for guide, pdf" }).waitFor();
  });

  await step("a rule is switched off with Space and reports its new state", async () => {
    const rule = page.getByRole("switch", { name: "Rule for link, presets" });

    await rule.focus();
    await page.keyboard.press("Space");
    await page.getByRole("status").filter({ hasText: "Rule switched off." }).waitFor();

    if ((await rule.getAttribute("aria-checked")) !== "false") throw new Error("the switch did not change");
  });

  console.log(`keyboard-flow: ${steps.length} flows completed with the keyboard only`);
} catch (error) {
  console.error(`FAIL after ${steps.length} flows: ${error.message}`);
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
}
