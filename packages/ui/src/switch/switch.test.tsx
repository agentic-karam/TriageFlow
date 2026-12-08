// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { Switch } from "./switch";

function Example() {
  const [on, setOn] = useState(false);

  return <Switch label="Smart match" checked={on} onChange={setOn} />;
}

it("is a named switch that reports and toggles its state", async () => {
  const { container } = render(<Example />);
  const control = screen.getByRole("switch", { name: "Smart match" });

  expect(control.getAttribute("aria-checked")).toBe("false");
  fireEvent.click(control);
  expect(control.getAttribute("aria-checked")).toBe("true");
  expect(await axeViolations(container)).toEqual([]);
});
