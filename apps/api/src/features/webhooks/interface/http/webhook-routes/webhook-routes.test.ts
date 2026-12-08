import { createHmac } from "node:crypto";
import type { IncomingComment } from "@triageflow/contracts";
import { expect, it } from "vitest";
import { webhookRoutes } from "./webhook-routes.js";

const appSecret = "test-app-secret";
const body = JSON.stringify({
  object: "instagram",
  entry: [
    {
      id: "acct",
      changes: [
        { field: "comments", value: { id: "c_1", text: "hi", from: { id: "u", username: "fan" }, media: { id: "m" } } },
      ],
    },
  ],
});
const sign = (payload: string) => `sha256=${createHmac("sha256", appSecret).update(payload).digest("hex")}`;

function app(startCommentWorkflow: (c: IncomingComment) => Promise<void> = async () => {}) {
  const seen = new Set<string>();
  const started: IncomingComment[] = [];
  const routes = webhookRoutes({
    appSecret,
    verifyToken: "verify-me",
    now: () => new Date("2026-12-07T10:00:00.000Z"),
    store: {
      claim: async (k) => !seen.has(k) && !!seen.add(k),
      release: async (k) => void seen.delete(k),
      countComment: async () => {},
    },
    startCommentWorkflow: async (c) => {
      await startCommentWorkflow(c);
      started.push(c);
    },
  });
  const post = (payload: string, signature: string | undefined = sign(payload)) =>
    routes.request("/webhooks/meta", {
      method: "POST",
      body: payload,
      headers: signature ? { "x-hub-signature-256": signature } : {},
    });

  return { routes, started, post };
}

it("answers Meta's subscription challenge only with the right verify token", async () => {
  const { routes } = app();
  const ok = await routes.request("/webhooks/meta?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345");

  expect([ok.status, await ok.text()]).toEqual([200, "12345"]);
  expect(
    (await routes.request("/webhooks/meta?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=12345")).status,
  ).toBe(403);
});

it("accepts a signed delivery and starts a workflow for the comment", async () => {
  const { post, started } = app();
  const res = await post(body);

  expect([res.status, await res.json()]).toEqual([200, { accepted: 1, duplicates: 0 }]);
  expect(started[0]).toMatchObject({
    platformCommentId: "c_1",
    accountId: "acct",
    receivedAt: "2026-12-07T10:00:00.000Z",
  });
});

it("rejects an unsigned or wrongly signed delivery before reading it", async () => {
  const { post, started } = app();

  expect((await post(body, "")).status).toBe(401);
  expect((await post(body, sign(`${body} `))).status).toBe(401);
  expect(started).toEqual([]);
});

it("acknowledges a repeated delivery without starting a second workflow", async () => {
  const { post, started } = app();

  await post(body);
  expect(await (await post(body)).json()).toEqual({ accepted: 0, duplicates: 1 });
  expect(started).toHaveLength(1);
});

it("acknowledges a signed payload it does not understand, so Meta does not retry it forever", async () => {
  const { post } = app();
  const unknown = JSON.stringify({
    object: "instagram",
    entry: [{ id: "a", changes: [{ field: "mentions", value: {} }] }],
  });

  expect(await (await post(unknown)).json()).toEqual({ accepted: 0, duplicates: 0 });
  expect((await post("not json")).status).toBe(400);
});

it("answers 500 when the workflow cannot be started, so Meta retries", async () => {
  const { post } = app(async () => {
    throw new Error("temporal unavailable");
  });

  expect((await post(body)).status).toBe(500);
});
