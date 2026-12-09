// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { axeViolations } from "../testing/axe";
import { CellLoader } from "./cell-loader";

it("announces a text status and hides the decorative cells", async () => {
  const { container } = render(<CellLoader label="Loading comments" cells={6} />);

  expect(screen.getByRole("status").textContent).toBe("Loading comments");
  expect(container.querySelector(".tf-cells")?.getAttribute("aria-hidden")).toBe("true");
  expect(container.querySelectorAll(".tf-cells > i")).toHaveLength(6);
  expect(await axeViolations(container)).toEqual([]);
});
