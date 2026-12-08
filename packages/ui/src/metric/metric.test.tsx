// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { Metric } from "./metric";

it("is a region named by its label, with the value as text", async () => {
  const { container } = render(<Metric label="Handled today" value="1,284" hint="97% without you" />);

  expect(screen.getByRole("region", { name: "Handled today" }).textContent).toContain("1,284");
  expect(await axeViolations(container)).toEqual([]);
});
