import type { IncomingComment } from "@triageflow/contracts";
import { expect, it } from "vitest";
import { type IntakeStore, receiveComments } from "./receive-webhook.js";

const comment = (id: string, accountId = "acct"): IncomingComment => ({
  platform: "instagram",
  platformCommentId: id,
  platformPostId: "m_1",
  accountId,
  authorPlatformId: "u_1",
  authorHandle: "fan",
  text: "hello",
  receivedAt: "2026-12-07T10:00:00.000Z",
});

function fakes() {
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const started: string[] = [];
  const store: IntakeStore = {
    claim: async (key) => !seen.has(key) && !!seen.add(key),
    release: async (key) => void seen.delete(key),
    countComment: async (accountId, day) =>
      void counts.set(`${accountId}:${day}`, (counts.get(`${accountId}:${day}`) ?? 0) + 1),
  };

  return { store, counts, started, start: async (c: IncomingComment) => void started.push(c.platformCommentId) };
}

it("starts one workflow per new comment and counts it for the account and day", async () => {
  const f = fakes();
  const result = await receiveComments([comment("c_1"), comment("c_2")], {
    store: f.store,
    startCommentWorkflow: f.start,
  });

  expect(result).toEqual({ accepted: 2, duplicates: 0 });
  expect(f.started).toEqual(["c_1", "c_2"]);
  expect(f.counts.get("acct:2026-12-07")).toBe(2);
});

it("drops a comment it has already seen, across deliveries and within one", async () => {
  const f = fakes();
  const deps = { store: f.store, startCommentWorkflow: f.start };

  await receiveComments([comment("c_1")], deps);
  expect(await receiveComments([comment("c_1"), comment("c_3"), comment("c_3")], deps)).toEqual({
    accepted: 1,
    duplicates: 2,
  });
  expect(f.started).toEqual(["c_1", "c_3"]);
});

it("the same comment id on another platform is a different comment", async () => {
  const f = fakes();
  const result = await receiveComments([comment("c_1"), { ...comment("c_1"), platform: "facebook" }], {
    store: f.store,
    startCommentWorkflow: f.start,
  });

  expect(result.accepted).toBe(2);
});

it("if starting the workflow fails the claim is released, so Meta's retry is not dropped as a duplicate", async () => {
  const f = fakes();

  let fail = true;

  const start = async (c: IncomingComment) => {
    if (fail) throw new Error("temporal unavailable");

    await f.start(c);
  };

  await expect(receiveComments([comment("c_1")], { store: f.store, startCommentWorkflow: start })).rejects.toThrow(
    "temporal unavailable",
  );
  expect(f.counts.size).toBe(0);
  fail = false;
  expect(await receiveComments([comment("c_1")], { store: f.store, startCommentWorkflow: start })).toEqual({
    accepted: 1,
    duplicates: 0,
  });
});
