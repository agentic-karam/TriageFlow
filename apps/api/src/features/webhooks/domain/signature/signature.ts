import { createHmac, timingSafeEqual } from "node:crypto";

const HEADER = /^sha256=([a-f0-9]{64})$/;

/** Verifies `X-Hub-Signature-256` over the raw request body (spec §7.4). Constant-time comparison. */
export function isValidSignature(rawBody: string, header: string | undefined, appSecret: string): boolean {
  const received = HEADER.exec(header ?? "")?.[1];

  if (!received) return false;

  const expected = createHmac("sha256", appSecret).update(rawBody).digest();

  return timingSafeEqual(expected, Buffer.from(received, "hex"));
}
