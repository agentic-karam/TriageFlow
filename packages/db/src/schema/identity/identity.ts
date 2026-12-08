import { pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { autonomyPreset, platform } from "../enums/enums.js";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  createdAt: createdAt(),
});

export const workspaces = pgTable("workspaces", {
  id: uuid("id").primaryKey().defaultRandom(),
  ownerId: uuid("owner_id")
    .notNull()
    .references(() => users.id),
  plan: text("plan").notNull().default("free"),
  autonomyPreset: autonomyPreset("autonomy_preset").notNull().default("autopilot"),
  createdAt: createdAt(),
});

export const connectedAccounts = pgTable(
  "connected_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspaces.id, { onDelete: "cascade" }),
    platform: platform("platform").notNull(),
    platformAccountId: text("platform_account_id").notNull(),
    displayName: text("display_name").notNull(),
    // Envelope-encrypted with KMS before it reaches this column; never a plain token (ADR-0016).
    tokenCiphertext: text("token_ciphertext").notNull(),
    tokenExpiresAt: timestamp("token_expires_at", { withTimezone: true }),
    status: text("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("connected_accounts_platform_account").on(t.platform, t.platformAccountId)],
);
