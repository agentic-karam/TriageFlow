// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { failNextMutation, fixtureApi } from "../../../../platform/api/fixture-api/fixture-api";
import { useHolds, useResolveHold } from "./use-holds";

afterEach(() => {
  cleanup();
  fixtureApi.reset();
});

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const announce = vi.fn();
  const view = renderHook(() => ({ holds: useHolds(), resolve: useResolveHold(announce) }), { wrapper });

  return { view, announce };
}

it("approving removes the hold from the queue before the server answers", async () => {
  const { view, announce } = setup();

  await waitFor(() => expect(view.result.current.holds.data).toHaveLength(3));

  act(() => view.result.current.resolve.mutate({ id: "h1", decision: "approve" }));

  await waitFor(() => expect(view.result.current.holds.data?.map((h) => h.id)).toEqual(["h2", "h3"]));
  expect(view.result.current.resolve.isPending).toBe(true);

  await waitFor(() => expect(announce).toHaveBeenCalledWith("Reply approved and sent."));
  expect(view.result.current.holds.data?.map((h) => h.id)).toEqual(["h2", "h3"]);
});

it("when the server refuses, the hold comes back and the creator is told", async () => {
  const { view, announce } = setup();

  await waitFor(() => expect(view.result.current.holds.data).toHaveLength(3));
  failNextMutation();

  act(() => view.result.current.resolve.mutate({ id: "h2", decision: "dismiss" }));

  await waitFor(() => expect(view.result.current.holds.data).toHaveLength(2));
  await waitFor(() =>
    expect(announce).toHaveBeenCalledWith("That did not go through. The comment is back in your queue."),
  );
  await waitFor(() => expect(view.result.current.holds.data?.map((h) => h.id)).toEqual(["h1", "h2", "h3"]));
});
