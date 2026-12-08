import assert from "node:assert/strict";
import { test } from "node:test";
import { findSpacingProblems, fixSpacing } from "./statement-spacing.mjs";

const lines = (...l) => `${l.join("\n")}\n`;
const fixed = (source) => fixSpacing("sample.ts", source);

test("different kinds of statement get one empty line between them", () => {
  const input = lines(
    "function f() {",
    "  let total = 0;",
    "  const items = load();",
    "  for (const item of items) total += item;",
    "  if (total > 10) warn();",
    "  return total;",
    "}",
  );
  const expected = lines(
    "function f() {",
    "  let total = 0;",
    "",
    "  const items = load();",
    "",
    "  for (const item of items) total += item;",
    "",
    "  if (total > 10) warn();",
    "",
    "  return total;",
    "}",
  );

  assert.equal(fixed(input), expected);
});

test("consecutive statements of the same kind stay together", () => {
  const input = lines(
    "function f(a) {",
    "  const x = 1;",
    "  const y = 2;",
    "  let p;",
    "  let q;",
    "  if (!a) return 0;",
    "  if (a > 9) return 9;",
    "  log(x);",
    "  log(y);",
    "  return p ?? q;",
    "}",
  );
  const expected = lines(
    "function f(a) {",
    "  const x = 1;",
    "  const y = 2;",
    "",
    "  let p;",
    "  let q;",
    "",
    "  if (!a) return 0;",
    "  if (a > 9) return 9;",
    "",
    "  log(x);",
    "  log(y);",
    "",
    "  return p ?? q;",
    "}",
  );

  assert.equal(fixed(input), expected);
});

test("already spaced code, and existing empty lines inside a group, are left alone", () => {
  const input = lines("const a = 1;", "", "const b = 2;", "", "run(a, b);");

  assert.equal(fixed(input), input);
  assert.deepEqual(findSpacingProblems("sample.ts", input), []);
});

test("functions and classes are always separated, even from each other", () => {
  const input = lines("function a() {}", "function b() {}", "class C {}", "export function d() {}");

  assert.equal(
    fixed(input),
    lines("function a() {}", "", "function b() {}", "", "class C {}", "", "export function d() {}"),
  );
});

test("imports stay together, exports group by what they export, types stay together", () => {
  const input = lines(
    'import a from "a";',
    'import b from "b";',
    "export const x = a;",
    "export const y = b;",
    "export type T = string;",
    "type U = number;",
    "interface V {}",
    "run();",
  );
  const expected = lines(
    'import a from "a";',
    'import b from "b";',
    "",
    "export const x = a;",
    "export const y = b;",
    "",
    "export type T = string;",
    "type U = number;",
    "interface V {}",
    "",
    "run();",
  );

  assert.equal(fixed(input), expected);
});

test("a comment above a statement moves with it: the empty line goes before the comment", () => {
  const input = lines("const a = 1;", "// explain the loop", "for (;;) {}");

  assert.equal(fixed(input), lines("const a = 1;", "", "// explain the loop", "for (;;) {}"));
});

test("a trailing comment stays on its line", () => {
  const input = lines("const a = 1; // why", "run(a);");

  assert.equal(fixed(input), lines("const a = 1; // why", "", "run(a);"));
});

test("nested blocks, switch cases, arrow bodies and class methods are covered", () => {
  const input = lines(
    "const f = () => {",
    "  const a = 1;",
    "  switch (a) {",
    "    case 1:",
    "      const b = 2;",
    "      use(b);",
    "      break;",
    "  }",
    "};",
    "class K {",
    "  m() {",
    "    const z = 1;",
    "    return z;",
    "  }",
    "}",
  );
  const out = fixed(input);

  assert.match(out, /const a = 1;\n\n {2}switch/);
  assert.match(out, /const b = 2;\n\n {6}use\(b\);\n\n {6}break;/);
  assert.match(out, /const z = 1;\n\n {4}return z;/);
});

test("statements sharing a line are not split, and Windows line endings are kept", () => {
  assert.equal(fixed("const a = 1; run(a);\n"), "const a = 1; run(a);\n");
  assert.equal(fixed("const a = 1;\r\nrun(a);\r\n"), "const a = 1;\r\n\r\nrun(a);\r\n");
});

test("problems name the line and both kinds; fixing is stable", () => {
  const input = lines("const a = 1;", "run(a);");

  assert.deepEqual(findSpacingProblems("sample.ts", input), [
    { line: 2, message: "expected an empty line between const and expression" },
  ]);
  assert.equal(fixed(fixed(input)), fixed(input));
});

test("TSX and plain JavaScript parse; a file with a syntax error is reported, not rewritten", () => {
  assert.match(fixSpacing("a.tsx", lines("const a = <div />;", "render(a);")), /;\n\nrender/);
  assert.match(fixSpacing("a.mjs", lines("const a = 1;", "run(a);")), /;\n\nrun/);
  assert.throws(() => fixSpacing("a.ts", "const = ;\n"), /a\.ts/);
});
