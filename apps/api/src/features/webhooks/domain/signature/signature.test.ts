import { createHmac } from "node:crypto";
import { expect, it } from "vitest";
import { isValidSignature } from "./signature.js";

const secret = "test-app-secret";
const body = '{"object":"instagram","entry":[]}';
const sign = (payload: string, key = secret) => `sha256=${createHmac("sha256", key).update(payload).digest("hex")}`;

it("accepts the signature Meta would send for this exact body", () => {
  expect(isValidSignature(body, sign(body), secret)).toBe(true);
});

it.each([
  ["a body changed by one character", `${body} `, sign(body)],
  ["a signature made with another secret", body, sign(body, "other")],
  ["a missing header", body, undefined],
  ["a header without the sha256= prefix", body, sign(body).slice(7)],
  ["a header of the wrong length", body, "sha256=abc"],
  ["a non-hex header of the right length", body, `sha256=${"z".repeat(64)}`],
])("rejects %s", (_, payload, header) => {
  expect(isValidSignature(payload, header, secret)).toBe(false);
});
