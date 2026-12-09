import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
// The simulator implements the same Graph calls; it is the test double for this client (spec §11.4).
// @ts-expect-error the simulator is a plain JavaScript tool without type declarations
import { startGraphApi } from "../../../../tools/meta-sim/meta-sim.mjs";
import { createMetaClient, MetaError } from "./client.ts";

type Call = { method: string; path: string; query: Record<string, string>; authorized: boolean; body?: unknown };

let graph: { port: number; calls: Call[]; failNext(code: number): void; close(): void };
let client: ReturnType<typeof createMetaClient>;

// A test value shaped like nothing real; built at run time so scanners do not flag it.
const accessToken = `test-${"t".repeat(12)}`;

beforeAll(async () => {
  graph = await startGraphApi(0);
  client = createMetaClient({
    graphVersion: "v26.0",
    hosts: { facebook: `http://127.0.0.1:${graph.port}`, instagram: `http://127.0.0.1:${graph.port}` },
  });
});
beforeEach(() => {
  graph.calls.length = 0;
});
afterAll(() => graph.close());

describe("replying", () => {
  it("Instagram: POST /{version}/{comment}/replies with the message, token in the header", async () => {
    const reply = await client.reply({ platform: "instagram", commentId: "c_1", message: "Thanks!", accessToken });

    expect(reply.id).toMatch(/^sim_reply_/);
    expect(graph.calls).toEqual([
      { method: "POST", path: "/v26.0/c_1/replies", query: {}, authorized: true, body: { message: "Thanks!" } },
    ]);
  });

  it("Facebook: POST /{version}/{comment}/comments", async () => {
    await client.reply({ platform: "facebook", commentId: "f_1", message: "Thanks!", accessToken });

    expect(graph.calls[0]).toMatchObject({ method: "POST", path: "/v26.0/f_1/comments", body: { message: "Thanks!" } });
  });
});

describe("hiding and deleting", () => {
  it("Instagram hides with the hide query parameter; Facebook with is_hidden in the body", async () => {
    await client.setHidden({ platform: "instagram", commentId: "c_1", hidden: true, accessToken });
    await client.setHidden({ platform: "facebook", commentId: "f_1", hidden: false, accessToken });

    expect(graph.calls[0]).toMatchObject({ method: "POST", path: "/v26.0/c_1", query: { hide: "true" } });
    expect(graph.calls[1]).toMatchObject({ method: "POST", path: "/v26.0/f_1", query: {}, body: { is_hidden: false } });
  });

  it("deletes with DELETE on the comment", async () => {
    await client.remove({ platform: "instagram", commentId: "c_9", accessToken });

    expect(graph.calls[0]).toMatchObject({ method: "DELETE", path: "/v26.0/c_9", authorized: true });
  });
});

describe("the token", () => {
  it("never appears in the URL or the body", async () => {
    await client.reply({ platform: "instagram", commentId: "c_1", message: "hi", accessToken });

    expect(JSON.stringify(graph.calls)).not.toContain(accessToken);
  });
});

describe("errors", () => {
  it.each([
    [429, "rate_limited", true],
    [190, "token_invalid", false],
    [100, "not_found", false],
  ] as const)("Graph failure %s becomes a typed %s error (retryable: %s)", async (inject, kind, retryable) => {
    graph.failNext(inject);

    const error = await client
      .reply({ platform: "instagram", commentId: "c_1", message: "hi", accessToken })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(MetaError);
    expect(error).toMatchObject({ kind, retryable });
    expect(String((error as Error).message)).not.toContain(accessToken);
  });

  it("an unreachable host is a retryable network error", async () => {
    const offline = createMetaClient({
      graphVersion: "v26.0",
      hosts: { facebook: "http://127.0.0.1:9", instagram: "http://127.0.0.1:9" },
    });

    await expect(offline.remove({ platform: "facebook", commentId: "f", accessToken })).rejects.toMatchObject({
      kind: "network",
      retryable: true,
    });
  });

  it("refuses ids that are not plain ids, so nothing can be smuggled into the path", async () => {
    await expect(client.remove({ platform: "instagram", commentId: "../me/accounts", accessToken })).rejects.toThrow(
      /comment id/,
    );
    expect(graph.calls).toEqual([]);
  });
});
