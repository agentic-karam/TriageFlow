import { describe, expect, it } from "vitest";
import { IncomingComment } from "./comment.ts";

const valid = {
  platform: "instagram",
  platformCommentId: "17900000000000001",
  platformPostId: "17800000000000001",
  accountId: "acc_1",
  authorPlatformId: "u_1",
  authorHandle: "someone",
  text: "Where did you get that lamp?",
  receivedAt: "2026-12-07T20:00:00.000Z",
};

describe("IncomingComment", () => {
  it("accepts a well-formed comment", () => {
    expect(IncomingComment.parse(valid).platform).toBe("instagram");
  });

  it("rejects an unknown platform", () => {
    expect(IncomingComment.safeParse({ ...valid, platform: "tiktok" }).success).toBe(false);
  });

  it("rejects empty text and text over the length cap", () => {
    expect(IncomingComment.safeParse({ ...valid, text: "" }).success).toBe(false);
    expect(IncomingComment.safeParse({ ...valid, text: "x".repeat(8001) }).success).toBe(false);
  });
});
