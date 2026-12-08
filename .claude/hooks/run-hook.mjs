// Shared runner: read the hook payload from stdin, block with exit 2 and a reason, and fail open on our own bugs (ADR-0015).
import { appendFileSync } from "node:fs";

export async function runHook(decide) {
  try {
    let raw = "";

    for await (const chunk of process.stdin) raw += chunk;

    const reason = decide(JSON.parse(raw));

    if (!reason) process.exit(0);

    console.error(reason);
    process.exit(2);
  } catch (error) {
    try {
      const line = JSON.stringify({ at: new Date().toISOString(), kind: "hook_failed_open", hook: process.argv[1], error: String(error) });

      appendFileSync(new URL("../memory/signals.jsonl", import.meta.url), `${line}\n`);
    } catch {}

    process.exit(0);
  }
}
