// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { OutcomePill } from "./outcome-pill";

it.each([
  ["replied", "Replied"],
  ["hidden", "Hidden"],
  ["hold", "Needs you"],
  ["none", "No action"],
  ["progress", "In progress"],
  ["failed", "Failed"],
] as const)("%s is stated in words, not by colour alone", async (outcome, label) => {
  const { container } = render(<OutcomePill outcome={outcome} />);

  expect(container.textContent).toBe(label);
  expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
  expect(await axeViolations(container)).toEqual([]);
});

it("extra detail is available to screen readers", () => {
  const { container } = render(<OutcomePill outcome="replied" detail="by keyword rule" />);

  expect(container.textContent).toBe("Replied, by keyword rule");
});
