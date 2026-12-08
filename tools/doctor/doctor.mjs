#!/usr/bin/env node
// `make doctor`: is every local service from `make dev` reachable? (spec §16.1)
import { connect } from "node:net";
import { fileURLToPath } from "node:url";

const SERVICES = [
  { name: "postgres", tcp: 5432 },
  { name: "redis", tcp: 6379 },
  { name: "temporal", tcp: 7233 },
  { name: "temporal ui", http: "http://127.0.0.1:8233/" },
  { name: "api", http: "http://127.0.0.1:8080/healthz" },
  { name: "web", http: "http://127.0.0.1:3000/" },
];

function checkTcp(port, timeoutMs) {
  return new Promise((resolve) => {
    const socket = connect({ port, host: "127.0.0.1", timeout: timeoutMs });
    const done = (reason) => {
      socket.destroy();
      resolve(reason);
    };

    socket.once("connect", () => done());
    socket.once("timeout", () => done("timed out"));
    socket.once("error", (e) => done(e.code ?? e.message));
  });
}

async function checkHttp(url, timeoutMs) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });

    return res.ok ? undefined : `HTTP ${res.status}`;
  } catch (e) {
    return e.cause?.code ?? e.name;
  }
}

/** @returns {Promise<{name: string, ok: boolean, reason?: string}[]>} */
export function checkServices(services = SERVICES, timeoutMs = 2000) {
  return Promise.all(
    services.map(async ({ name, tcp, http }) => {
      const reason = await (tcp ? checkTcp(tcp, timeoutMs) : checkHttp(http, timeoutMs));

      return reason ? { name, ok: false, reason } : { name, ok: true };
    }),
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = await checkServices();

  for (const r of results) console.log(`${r.ok ? "ok  " : "DOWN"}  ${r.name}${r.ok ? "" : `  (${r.reason})`}`);

  const down = results.filter((r) => !r.ok).length;

  console.log(
    down ? `${down} of ${results.length} services are not reachable: run 'make dev'` : "all services healthy",
  );
  process.exit(down ? 1 : 0);
}
