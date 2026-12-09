import { cleanup } from "@testing-library/react";
import axe from "axe-core";
import { afterEach } from "vitest";

afterEach(cleanup);

/**
 * The ids of the violations found by axe's WCAG 2.1 A and AA rules on rendered markup (ADR-0022). Colour contrast is excluded here because
 * jsdom does not lay out or paint; contrast is covered by the token test and by the page checks in a real browser.
 */
export async function axeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    rules: { "color-contrast": { enabled: false } },
  });

  return results.violations.map((violation) => violation.id);
}
