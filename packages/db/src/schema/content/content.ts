import { type AnyPgColumn, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { connectedAccounts } from "../identity/identity.js";

export const posts = pgTable(
  "posts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    accountId: uuid("account_id")
      .notNull()
      .references(() => connectedAccounts.id, { onDelete: "cascade" }),
    platformPostId: text("platform_post_id").notNull(),
    caption: text("caption"),
    mediaType: text("media_type"),
    permalink: text("permalink"),
    thumbnailUrl: text("thumbnail_url"),
    postedAt: timestamp("posted_at", { withTimezone: true }),
  },
  (t) => [uniqueIndex("posts_account_platform_post").on(t.accountId, t.platformPostId)],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    postId: uuid("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    platformCommentId: text("platform_comment_id").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => comments.id, { onDelete: "cascade" }),
    authorHandle: text("author_handle").notNull(),
    authorPlatformId: text("author_platform_id").notNull(),
    // Untrusted data. Nullable because retention nulls the text and keeps the row (spec §12).
    text: text("text"),
    language: text("language"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("comments_platform_comment_id").on(t.platformCommentId),
    index("comments_post_received").on(t.postId, t.receivedAt),
  ],
);
