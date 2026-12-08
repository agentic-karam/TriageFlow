import { describe, expect, it } from "vitest";
import { commentsFromWebhook } from "./meta-payload.js";

const receivedAt = "2026-12-07T10:00:00.000Z";
const instagram = {
  object: "instagram",
  entry: [
    {
      id: "ig_account_1",
      time: 1765101600,
      changes: [
        {
          field: "comments",
          value: { id: "c_1", text: "love this", from: { id: "u_9", username: "fan" }, media: { id: "m_1" } },
        },
      ],
    },
  ],
};
const facebook = {
  object: "page",
  entry: [
    {
      id: "page_1",
      time: 1765101600,
      changes: [
        {
          field: "feed",
          value: {
            item: "comment",
            verb: "add",
            comment_id: "fc_1",
            post_id: "post_1",
            parent_id: "post_1",
            message: "hello",
            from: { id: "u_2", name: "Sam" },
          },
        },
      ],
    },
  ],
};

describe("commentsFromWebhook", () => {
  it("reads an Instagram comment", () => {
    expect(commentsFromWebhook(instagram, receivedAt)).toEqual([
      {
        platform: "instagram",
        platformCommentId: "c_1",
        platformPostId: "m_1",
        accountId: "ig_account_1",
        authorPlatformId: "u_9",
        authorHandle: "fan",
        text: "love this",
        receivedAt,
      },
    ]);
  });

  it("reads an Instagram reply with its parent", () => {
    const payload = structuredClone(instagram);

    Object.assign(payload.entry[0]?.changes[0]?.value ?? {}, { parent_id: "c_0" });
    expect(commentsFromWebhook(payload, receivedAt)[0]?.parentCommentId).toBe("c_0");
  });

  it("reads the Business Login for Instagram shape: field and value directly on the entry", () => {
    const value = {
      id: "c_7",
      text: "nice",
      from: { id: "u_3", username: "ana" },
      media: { id: "m_2", media_product_type: "REELS" },
    };
    const payload = {
      object: "instagram",
      entry: [{ id: "ig_account_1", time: 1765101600, field: "comments", value }],
    };

    expect(commentsFromWebhook(payload, receivedAt)).toMatchObject([
      { platformCommentId: "c_7", platformPostId: "m_2", accountId: "ig_account_1", authorHandle: "ana" },
    ]);
  });

  it("reads an Instagram comment whose id arrives as comment_id, with the extra documented fields", () => {
    const payload = structuredClone(instagram);
    const value = {
      comment_id: "c_8",
      text: "hey",
      from: { id: "u_9", username: "fan", self_ig_scoped_id: "s_1" },
      media: { id: "m_1", ad_id: "ad_1", original_media_id: "m_0" },
    };

    Object.assign(payload.entry[0] ?? {}, { changes: [{ field: "comments", value }] });
    expect(commentsFromWebhook(payload, receivedAt)[0]?.platformCommentId).toBe("c_8");
  });

  it("drops an Instagram comment that has no text field at all (a GIF or sticker)", () => {
    const payload = structuredClone(instagram);

    Object.assign(payload.entry[0] ?? {}, {
      changes: [{ field: "comments", value: { id: "c_9", from: { id: "u", username: "fan" }, media: { id: "m" } } }],
    });
    expect(commentsFromWebhook(payload, receivedAt)).toEqual([]);
  });

  it("ignores live_comments, which are a separate high-volume field", () => {
    const payload = structuredClone(instagram);

    Object.assign(payload.entry[0]?.changes[0] ?? {}, { field: "live_comments" });
    expect(commentsFromWebhook(payload, receivedAt)).toEqual([]);
  });

  it("reads a Facebook top-level comment; the post is not its parent comment", () => {
    expect(commentsFromWebhook(facebook, receivedAt)).toEqual([
      {
        platform: "facebook",
        platformCommentId: "fc_1",
        platformPostId: "post_1",
        accountId: "page_1",
        authorPlatformId: "u_2",
        authorHandle: "Sam",
        text: "hello",
        receivedAt,
      },
    ]);
  });

  it("ignores Facebook feed events that are not a new comment", () => {
    const edited = structuredClone(facebook);

    Object.assign(edited.entry[0]?.changes[0]?.value ?? {}, { verb: "edited" });

    const reaction = structuredClone(facebook);

    Object.assign(reaction.entry[0]?.changes[0]?.value ?? {}, { item: "reaction" });
    expect(commentsFromWebhook(edited, receivedAt)).toEqual([]);
    expect(commentsFromWebhook(reaction, receivedAt)).toEqual([]);
  });

  it("ignores fields it does not handle and comments with no text", () => {
    expect(
      commentsFromWebhook(
        { object: "instagram", entry: [{ id: "a", changes: [{ field: "mentions", value: {} }] }] },
        receivedAt,
      ),
    ).toEqual([]);

    const empty = structuredClone(instagram);

    Object.assign(empty.entry[0]?.changes[0]?.value ?? {}, { text: "" });
    expect(commentsFromWebhook(empty, receivedAt)).toEqual([]);
  });

  it("returns nothing for a payload of the wrong shape instead of throwing", () => {
    for (const bad of [null, "x", {}, { object: "whatsapp", entry: [] }, { object: "instagram", entry: "no" }])
      expect(commentsFromWebhook(bad, receivedAt)).toEqual([]);
  });
});
