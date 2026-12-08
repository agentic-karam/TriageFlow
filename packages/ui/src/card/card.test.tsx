// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { Card } from "./card";

it("renders the chosen element and variant with no axe violations", async () => {
  const { container } = render(
    <Card as="section" variant="glass" aria-label="Today">
      content
    </Card>,
  );

  expect(container.querySelector("section")?.getAttribute("data-variant")).toBe("glass");
  expect(await axeViolations(container)).toEqual([]);
});
