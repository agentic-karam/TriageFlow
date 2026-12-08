import { expect, it } from "vitest";
import { loadEnv } from "./env.js";

const valid = {
  REDIS_URL: "redis://127.0.0.1:6379",
  META_APP_SECRET: "a".repeat(32),
  META_VERIFY_TOKEN: "b".repeat(32),
};

it("loads a complete environment and defaults only the port", () => {
  expect(loadEnv(valid)).toEqual({ ...valid, PORT: 8080 });
  expect(loadEnv({ ...valid, PORT: "9000" }).PORT).toBe(9000);
});

it("fails fast on a missing credential and names it without printing any value", () => {
  const attempt = () => loadEnv({ ...valid, META_APP_SECRET: undefined, META_VERIFY_TOKEN: "short" });

  expect(attempt).toThrow(/META_APP_SECRET, META_VERIFY_TOKEN/);
  expect(attempt).not.toThrow(/short|bbbb/);
});
