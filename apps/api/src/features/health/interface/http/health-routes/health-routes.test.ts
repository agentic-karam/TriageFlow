import { describe, expect, it } from "vitest";
import { healthRoutes } from "./health-routes.js";

describe("GET /healthz", () => {
  it("answers 200 with the service name", async () => {
    const res = await healthRoutes.request("/healthz");

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", service: "api" });
  });
});
