// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { axeViolations } from "../testing/axe";
import { Button } from "./button";

it("is a button with its text as its name, and has no axe violations", async () => {
  const { container } = render(<Button variant="primary">Approve</Button>);

  expect(screen.getByRole("button", { name: "Approve" }).getAttribute("type")).toBe("button");
  expect(await axeViolations(container)).toEqual([]);
});

it("does nothing when disabled", () => {
  const onClick = vi.fn();

  render(
    <Button disabled onClick={onClick}>
      Send
    </Button>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
  expect(onClick).not.toHaveBeenCalled();
});

it("an icon-only button without a name is caught by axe", async () => {
  const { container } = render(<Button />);

  expect(await axeViolations(container)).toContain("button-name");
});
