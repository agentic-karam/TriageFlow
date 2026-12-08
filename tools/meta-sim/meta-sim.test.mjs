import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, test } from "node:test";
import { buildWebhook, loadScenario, replay, signBody, startGraphApi } from "./meta-sim.mjs";

test("an Instagram webhook has the shape the api parses, and a Facebook one differs", () => {
  const ig = buildWebhook({
    platform: "instagram",
    accountId: "acct",
    commentId: "c1",
    postId: "m1",
    text: "hi",
    authorId: "u1",
    authorName: "fan",
  });

  assert.deepEqual(ig.entry[0].changes[0], {
    field: "comments",
    value: { id: "c1", text: "hi", from: { id: "u1", username: "fan" }, media: { id: "m1" } },
  });

  const fb = buildWebhook({
    platform: "facebook",
    accountId: "page",
    commentId: "c1",
    postId: "p1",
    text: "hi",
    authorId: "u1",
    authorName: "Sam",
  });

  assert.equal(fb.object, "page");
  assert.deepEqual(fb.entry[0].changes[0].value, {
    item: "comment",
    verb: "add",
    comment_id: "c1",
    post_id: "p1",
    parent_id: "p1",
    message: "hi",
    from: { id: "u1", name: "Sam" },
  });
});

test("the signature is HMAC-SHA256 of the exact body, in Meta's header format", () => {
  assert.equal(signBody("{}", "k"), `sha256=${createHmac("sha256", "k").update("{}").digest("hex")}`);
});

test("every scenario line has a known label and text", () => {
  const rows = loadScenario("mixed");

  assert.ok(rows.length >= 10);

  for (const row of rows)
    assert.match(row.label, /^(praise|question|feedback|neutral|spam|toxic|threat|crisis|sensitive)$/);

  assert.ok(rows.some((row) => row.injection));
});

test("replay sends every row once, with unique comment ids, paced by the rate", async () => {
  const sent = [];
  const waits = [];
  const count = await replay({
    rows: [{ text: "a" }, { text: "b" }, { text: "c" }],
    rate: 4,
    send: async (c) => sent.push(c),
    sleep: async (ms) => waits.push(ms),
  });

  assert.equal(count, 3);
  assert.equal(new Set(sent.map((c) => c.commentId)).size, 3);
  assert.deepEqual(waits, [250, 250]);
});

const graph = await startGraphApi(0);

after(() => graph.close());

const call = (method, path, body) =>
  fetch(`http://127.0.0.1:${graph.port}${path}`, {
    method,
    ...(body ? { body: JSON.stringify(body), headers: { "content-type": "application/json" } } : {}),
  });

test("the fake Graph API records replies and hides, and returns an id for a reply", async () => {
  const reply = await call("POST", "/c_1/replies", { message: "thanks!" });

  assert.equal(reply.status, 200);
  assert.match((await reply.json()).id, /^sim_reply_/);
  assert.equal((await call("POST", "/c_2", { hide: true })).status, 200);
  assert.deepEqual(
    graph.calls.map((c) => [c.method, c.path]),
    [
      ["POST", "/c_1/replies"],
      ["POST", "/c_2"],
    ],
  );
  assert.deepEqual(graph.calls[0].body, { message: "thanks!" });
});

test("failures can be injected for the next call only", async () => {
  graph.failNext(429);

  const limited = await call("POST", "/c_3/replies", { message: "x" });

  assert.equal(limited.status, 429);
  assert.equal((await limited.json()).error.code, 4);
  assert.equal((await call("POST", "/c_3/replies", { message: "x" })).status, 200);
  graph.failNext(190);
  assert.equal((await (await call("POST", "/c_4/replies", { message: "x" })).json()).error.code, 190);
});
