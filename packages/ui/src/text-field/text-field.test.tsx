// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { TextField } from "./text-field";

it("the label names the input, and the hint describes it", async () => {
  const { container } = render(<TextField label="Keyword" hint="A word or short phrase" />);
  const input = screen.getByRole("textbox", { name: "Keyword" });

  expect(document.getElementById(input.getAttribute("aria-describedby") as string)?.textContent).toBe(
    "A word or short phrase",
  );
  expect(await axeViolations(container)).toEqual([]);
});

it("an error is stated in text, tied to the input, and marks it invalid", async () => {
  const { container } = render(<TextField label="Keyword" error="Enter at least one keyword" />);
  const input = screen.getByRole("textbox", { name: "Keyword" });

  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(screen.getByRole("alert").id).toBe(input.getAttribute("aria-describedby"));
  expect(await axeViolations(container)).toEqual([]);
});

it("an input without a label is caught by axe", async () => {
  const { container } = render(<input />);

  expect(await axeViolations(container)).toContain("label");
});
