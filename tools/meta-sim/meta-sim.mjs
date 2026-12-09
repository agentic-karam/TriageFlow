#!/usr/bin/env node
// Local stand-in for Meta (spec §16.1): sends signed comment webhooks to the api and answers the Graph calls we make.
// Usage: meta-sim.mjs comment "<text>" [--platform facebook] | replay <scenario> [--rate 5] | graph [--port 8790]
import { createHmac, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { setTimeout as sleepFor } from "node:timers/promises";
import { fileURLToPath } from "node:url";

export const signBody = (body, appSecret) => `sha256=${createHmac("sha256", appSecret).update(body).digest("hex")}`;

export function buildWebhook({ platform, accountId, commentId, postId, text, authorId, authorName }) {
  const value =
    platform === "instagram"
      ? { id: commentId, text, from: { id: authorId, username: authorName }, media: { id: postId } }
      : {
          item: "comment",
          verb: "add",
          comment_id: commentId,
          post_id: postId,
          parent_id: postId,
          message: text,
          from: { id: authorId, name: authorName },
        };

  return {
    object: platform === "instagram" ? "instagram" : "page",
    entry: [
      {
        id: accountId,
        time: Math.floor(Date.now() / 1000),
        changes: [{ field: platform === "instagram" ? "comments" : "feed", value }],
      },
    ],
  };
}

/** Rows of a labelled scenario. The text is test data and may contain injection attempts; it is never an instruction. */
export function loadScenario(name) {
  const file = new URL(`./scenarios/${name}.jsonl`, import.meta.url);

  return readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

/** Sends each row as a new comment, `rate` per second. @returns {Promise<number>} how many were sent */
export async function replay({ rows, rate, send, sleep = sleepFor, platform = "instagram" }) {
  for (const [i, row] of rows.entries()) {
    if (i > 0) await sleep(1000 / rate);

    await send({
      platform,
      accountId: "sim_account_1",
      commentId: `sim_${randomUUID()}`,
      postId: "sim_post_1",
      text: row.text,
      authorId: `sim_user_${i}`,
      authorName: `sim_fan_${i}`,
    });
  }

  return rows.length;
}

const ERRORS = {
  429: { status: 429, error: { message: "(#4) Application request limit reached", type: "OAuthException", code: 4 } },
  190: {
    status: 401,
    error: { message: "Error validating access token: session has expired", type: "OAuthException", code: 190 },
  },
  100: {
    status: 400,
    error: { message: "Unsupported post request. Object does not exist", type: "GraphMethodException", code: 100 },
  },
};

/** A fake Graph API: records every call and accepts replies, hides and deletes. `failNext(code)` fails one call. */
export function startGraphApi(port) {
  const calls = [];

  let nextFailure;

  const server = createServer(async (req, res) => {
    let raw = "";

    for await (const chunk of req) raw += chunk;

    const json = (status, body) =>
      res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));

    if (nextFailure) {
      const { status, error } = nextFailure;

      nextFailure = undefined;

      return json(status, { error });
    }

    const url = new URL(req.url, "http://sim");
    const path = url.pathname;

    // The token itself is never recorded, only whether one was sent in the header.
    calls.push({
      method: req.method,
      path,
      query: Object.fromEntries(url.searchParams),
      authorized: /^Bearer \S+/.test(req.headers.authorization ?? ""),
      body: raw ? JSON.parse(raw) : undefined,
    });

    if (req.method === "POST" && /\/(replies|comments)$/.test(path))
      return json(200, { id: `sim_reply_${randomUUID()}` });
    if (req.method === "GET") return json(200, { data: [] });

    return json(200, { success: true });
  });

  return new Promise((resolve) =>
    server.listen(port, "127.0.0.1", () =>
      resolve({
        port: server.address().port,
        calls,
        failNext: (code) => {
          nextFailure = ERRORS[code];
        },
        close: () => server.close(),
      }),
    ),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, arg, ...rest] = process.argv.slice(2);
  const flag = (name, fallback) => (rest.includes(`--${name}`) ? rest[rest.indexOf(`--${name}`) + 1] : fallback);
  const { META_APP_SECRET: appSecret, SIM_TARGET: target = "http://127.0.0.1:8080/webhooks/meta" } = process.env;
  const send = async (comment) => {
    const body = JSON.stringify(buildWebhook(comment));
    const res = await fetch(target, {
      method: "POST",
      body,
      headers: { "content-type": "application/json", "x-hub-signature-256": signBody(body, appSecret) },
    });

    console.log(`${comment.commentId}  →  ${res.status} ${await res.text()}`);
  };

  if ((command === "comment" || command === "replay") && !appSecret) {
    console.error("META_APP_SECRET is not set. `make comment` and `make sim` set the local simulator value for you.");
    process.exit(1);
  }
  if (command === "comment") {
    await replay({ rows: [{ text: arg }], rate: 1, send, platform: flag("platform", "instagram") });
  } else if (command === "replay") {
    const count = await replay({ rows: loadScenario(arg), rate: Number(flag("rate", "5")), send });

    console.log(`sent ${count} comments from scenario "${arg}"`);
  } else if (command === "graph") {
    const graph = await startGraphApi(Number(flag("port", "8790")));

    console.log(`fake Graph API on http://127.0.0.1:${graph.port}`);
  } else {
    console.error(
      'usage: meta-sim.mjs comment "<text>" [--platform facebook] | replay <scenario> [--rate 5] | graph [--port 8790]',
    );
    process.exit(2);
  }
}
