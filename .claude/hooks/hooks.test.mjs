import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { decide as command } from "./command-guard.mjs";
import { decide as credential } from "./credential-guard.mjs";
import { decide as protectedPath } from "./protected-paths.mjs";
import { plan } from "./session-start.mjs";

const bash = (c) => ({ tool_name: "Bash", tool_input: { command: c } });
const file = (tool_name, file_path, extra = {}) => ({ tool_name, tool_input: { file_path, ...extra } });

test("command guard blocks what destroys work, skips checks, or touches production", () => {
  for (const c of [
    "git add -A && git commit -m x",
    "git add .",
    "git commit --no-verify -m x",
    "git push --force origin main",
    "git push origin main -f",
    "git reset --hard HEAD~1",
    "git clean -fd",
    "rm -rf /",
    "rm -rf ~",
    "terraform apply -auto-approve",
    "kubectl delete deployment api",
    "psql $PROD_URL -c 'drop table comments' # production",
  ])
    assert.ok(command(bash(c)), `should block: ${c}`);
});

test("command guard allows ordinary work", () => {
  for (const c of [
    "git add apps/api/src/main.ts docs/adr",
    "git commit -m 'feat: x'",
    "git push -u origin feat/x",
    "git push --force-with-lease origin feat/x",
    "rm -rf node_modules/.cache",
    "rm -rf ./dist",
    "pnpm test",
    "git restore --staged apps/api/src/main.ts",
    "terraform plan",
  ])
    assert.equal(command(bash(c)), undefined, `should allow: ${c}`);
});

test("credential guard refuses env files, credential stores, and printing secrets", () => {
  assert.ok(credential(file("Read", "/repo/apps/api/.env")));
  assert.ok(credential(file("Read", "/repo/.env.production")));
  assert.ok(credential(file("Write", "/repo/infra/service-account-credentials.json")));
  assert.ok(credential(file("Read", "/home/me/.ssh/id_ed25519")));

  for (const c of ["cat apps/api/.env", "source .env && pnpm dev", "gcloud secrets versions access latest --secret=meta", "printenv", "echo $META_APP_SECRET"])
    assert.ok(credential(bash(c)), `should block: ${c}`);

  assert.ok(credential(file("Write", "/repo/x.ts", { content: `const k = "sk-${"a1".repeat(15)}"` })));
  assert.ok(credential(file("Edit", "/repo/x.ts", { new_string: "-----BEGIN RSA PRIVATE KEY-----" })));
});

test("credential guard allows the env contract, examples, and ordinary commands", () => {
  assert.equal(credential(file("Read", "/repo/apps/api/.env.example")), undefined);
  assert.equal(credential(file("Edit", "/repo/apps/api/src/platform/env/env.ts", { new_string: "META_APP_SECRET: z.string().min(16)," })), undefined);

  for (const c of ["cat apps/api/.env.example", "pnpm test", "env PORT=8080 pnpm dev", "grep -rn environment docs"])
    assert.equal(credential(bash(c)), undefined, `should allow: ${c}`);
});

test("protected paths cannot be edited directly or through the shell, but can be read", () => {
  assert.ok(protectedPath(file("Edit", "/repo/.claude/settings.json")));
  assert.ok(protectedPath(file("Write", "/repo/.claude/hooks/command-guard.mjs")));
  assert.ok(protectedPath(file("Edit", "/repo/.github/workflows/ci.yml")));
  assert.ok(protectedPath(file("Edit", "/repo/tools/structure-lint/structure-lint.mjs")));

  for (const c of ["sed -i 's/x/y/' .claude/settings.json", "echo '{}' > .claude/settings.json", "git checkout main -- .github/CODEOWNERS", "mv x .claude/hooks/command-guard.mjs"])
    assert.ok(protectedPath(bash(c)), `should block: ${c}`);

  assert.equal(protectedPath(bash("cat .claude/settings.json")), undefined);
  assert.equal(protectedPath(bash("node --test .claude/hooks/hooks.test.mjs")), undefined);
  assert.equal(protectedPath(file("Edit", "/repo/.claude/agents/architect.md")), undefined);
  assert.equal(protectedPath(file("Edit", "/repo/apps/api/src/main.ts")), undefined);
});

test("session start reports missing setup and makes the owner the author only in a bot session", () => {
  const ownerFile = "Ada Lovelace <ada@example.test>\n";

  assert.deepEqual(plan({ hasLocalSettings: true, gitEmail: "ada@example.test", authorEmail: "", ownerFile }), { messages: [] });
  assert.match(plan({ hasLocalSettings: false, gitEmail: "ada@example.test", authorEmail: "", ownerFile }).messages[0], /make setup/);
  assert.deepEqual(plan({ hasLocalSettings: true, gitEmail: "noreply@anthropic.com", authorEmail: "", ownerFile }).author, { name: "Ada Lovelace", email: "ada@example.test" });
  assert.equal(plan({ hasLocalSettings: true, gitEmail: "noreply@anthropic.com", authorEmail: "ada@example.test", ownerFile }).author, undefined);
  assert.match(plan({ hasLocalSettings: true, gitEmail: "noreply@anthropic.com", authorEmail: "", ownerFile: "" }).messages[0], /do not commit/);
});

const run = (hook, input) => spawnSync("node", [fileURLToPath(new URL(hook, import.meta.url))], { input, encoding: "utf8" });

test("as a process: exit 2 with the reason on a block, 0 on allow, and 0 on a payload it cannot read", () => {
  const blocked = run("./command-guard.mjs", JSON.stringify(bash("git add -A")));

  assert.equal(blocked.status, 2);
  assert.match(blocked.stderr, /Stage files by path/);
  assert.equal(run("./command-guard.mjs", JSON.stringify(bash("pnpm test"))).status, 0);
  assert.equal(run("./credential-guard.mjs", "this is not json").status, 0);
});
