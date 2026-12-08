import assert from "node:assert/strict";
import { createServer as http } from "node:http";
import { createServer as tcp } from "node:net";
import { after, test } from "node:test";
import { checkServices } from "./doctor.mjs";

const servers = [];
const listen = (server) =>
  new Promise((resolve) => {
    servers.push(server);
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });

after(() => {
  for (const s of servers) s.close();
});

test("an open TCP port and a 200 response are healthy", async () => {
  const tcpPort = await listen(tcp((socket) => socket.end()));
  const httpPort = await listen(http((_, res) => res.end("ok")));
  const results = await checkServices([
    { name: "db", tcp: tcpPort },
    { name: "api", http: `http://127.0.0.1:${httpPort}/healthz` },
  ]);

  assert.deepEqual(results, [
    { name: "db", ok: true },
    { name: "api", ok: true },
  ]);
});

test("a closed port and a 500 response are reported with a reason", async () => {
  const closed = await listen(tcp());

  await new Promise((r) => servers.pop().close(r));

  const httpPort = await listen(
    http((_, res) => {
      res.statusCode = 500;
      res.end();
    }),
  );
  const [db, api] = await checkServices([
    { name: "db", tcp: closed },
    { name: "api", http: `http://127.0.0.1:${httpPort}/` },
  ]);

  assert.equal(db.ok, false);
  assert.match(db.reason, /ECONNREFUSED/);
  assert.deepEqual(api, { name: "api", ok: false, reason: "HTTP 500" });
});

test("a server that never answers times out instead of hanging", async () => {
  const port = await listen(http(() => {}));
  const [slow] = await checkServices([{ name: "slow", http: `http://127.0.0.1:${port}/` }], 200);

  assert.equal(slow.ok, false);
});
