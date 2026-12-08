// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { SegmentedTabs } from "./segmented-tabs";

const tabs = [
  { id: "all", label: "All", count: 12 },
  { id: "replied", label: "Replied", count: 7 },
  { id: "hidden", label: "Hidden", count: 3 },
] as const;

function Example() {
  const [value, setValue] = useState<(typeof tabs)[number]["id"]>("all");

  return (
    <>
      <SegmentedTabs label="Outcome" tabs={tabs} value={value} onChange={setValue} panelId="panel" />
      <div role="tabpanel" id="panel" aria-labelledby={`panel-tab-${value}`}>
        {value}
      </div>
    </>
  );
}

it("has one tab stop, and the selected tab is announced", async () => {
  const { container } = render(<Example />);

  expect(screen.getAllByRole("tab").map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);
  expect(screen.getByRole("tab", { name: "All 12" }).getAttribute("aria-selected")).toBe("true");
  expect(await axeViolations(container)).toEqual([]);
});

it("arrow keys move and select, wrapping at the ends; Home and End jump", () => {
  render(<Example />);

  const press = (key: string) => fireEvent.keyDown(document.activeElement as Element, { key });

  screen.getByRole("tab", { name: "All 12" }).focus();
  press("ArrowRight");
  expect(screen.getByRole("tabpanel").textContent).toBe("replied");
  expect(document.activeElement?.textContent).toBe("Replied 7");
  press("End");
  expect(screen.getByRole("tabpanel").textContent).toBe("hidden");
  press("ArrowRight");
  expect(screen.getByRole("tabpanel").textContent).toBe("all");
  press("ArrowLeft");
  expect(screen.getByRole("tabpanel").textContent).toBe("hidden");
  press("Home");
  expect(screen.getByRole("tabpanel").textContent).toBe("all");
});
