import { type KeywordRule, Label, type Platform, PolicySettings } from "@triageflow/contracts";
import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { z } from "zod";
import { UnknownAccount } from "../comment-store/comment-store.js";
import type { Database } from "../connect/connect.js";
import { posts } from "../schema/content/content.js";
import { connectedAccounts, workspaces } from "../schema/identity/identity.js";
import { modelVersions } from "../schema/operations/operations.js";
import { keywordRules, knowledgeItems, policySettings } from "../schema/settings/settings.js";

// A threshold no probability reaches: the label always goes to the next tier. Same value as the trainer's.
const NEVER_ACCEPT = 1.01;

// shortcut: the shape of `model_versions.thresholds_json` is fixed here by its only reader; move it to
// contracts when the model registry gets a writer (spec §9). It mirrors `accept_hi` in the trainer's model.json.
const Thresholds = z.object({ accept_hi: z.partialRecord(Label, z.number()) });

/** What the pipeline needs to know about an account, in the pipeline's own terms: platform ids, contract shapes. */
export type AccountContext = {
  creatorPlatformId: string;
  settings: PolicySettings;
  blocklist: string[];
  allowlist: string[];
  linkWhitelist: string[];
  keywordRules: (KeywordRule & { sentCount: number })[];
  knowledgeText: string;
  acceptHi: Record<Label, number>;
};

/** Reads everything the pipeline needs for one comment's account. Read-only, so safe to retry. */
export async function loadAccountContext(
  database: Database,
  comment: { platform: Platform; accountId: string },
): Promise<AccountContext> {
  const [account] = await database
    .select({
      id: connectedAccounts.id,
      workspaceId: connectedAccounts.workspaceId,
      preset: workspaces.autonomyPreset,
    })
    .from(connectedAccounts)
    .innerJoin(workspaces, eq(workspaces.id, connectedAccounts.workspaceId))
    .where(
      and(eq(connectedAccounts.platform, comment.platform), eq(connectedAccounts.platformAccountId, comment.accountId)),
    );

  if (!account) throw new UnknownAccount();

  const [settingsRows, ruleRows, postRows, knowledgeRows, modelRows] = await Promise.all([
    // The account's own row sorts before the workspace default (nulls last).
    database
      .select()
      .from(policySettings)
      .where(
        and(
          eq(policySettings.workspaceId, account.workspaceId),
          or(eq(policySettings.accountId, account.id), isNull(policySettings.accountId)),
        ),
      )
      .orderBy(asc(policySettings.accountId))
      .limit(1),
    database.select().from(keywordRules).where(eq(keywordRules.accountId, account.id)),
    database
      .select({ id: posts.id, platformPostId: posts.platformPostId })
      .from(posts)
      .where(eq(posts.accountId, account.id)),
    database
      .select({ title: knowledgeItems.title, body: knowledgeItems.body })
      .from(knowledgeItems)
      .where(and(eq(knowledgeItems.workspaceId, account.workspaceId), eq(knowledgeItems.active, true)))
      .orderBy(asc(knowledgeItems.title)),
    database
      .select({ thresholds: modelVersions.thresholdsJson })
      .from(modelVersions)
      .where(eq(modelVersions.status, "production"))
      .orderBy(desc(modelVersions.createdAt))
      .limit(1),
  ]);

  const stored = settingsRows[0];
  const platformPostIds = new Map(postRows.map((post) => [post.id, post.platformPostId]));
  const accepted = modelRows[0] ? Thresholds.parse(modelRows[0].thresholds).accept_hi : {};

  return {
    creatorPlatformId: comment.accountId,
    // jsonb has no shape of its own, so what comes out is checked against the contract.
    settings: stored ? PolicySettings.parse(stored.matrixJson) : { preset: account.preset, overrides: {} },
    blocklist: stored?.blocklist ?? [],
    allowlist: stored?.allowlist ?? [],
    linkWhitelist: stored?.linkWhitelist ?? [],
    keywordRules: ruleRows.map((rule) => ({
      id: rule.id,
      accountId: comment.accountId,
      keywords: rule.keywords,
      messages: rule.messages,
      // A rule stores our post ids; the pipeline matches on the platform's. A post that has gone is dropped.
      postIds: rule.postIds.flatMap((id) => platformPostIds.get(id) ?? []),
      smartMatch: rule.smartMatch,
      cooldownHours: rule.cooldownHours,
      ...(rule.activeFrom ? { activeFrom: rule.activeFrom.toISOString() } : {}),
      ...(rule.activeUntil ? { activeUntil: rule.activeUntil.toISOString() } : {}),
      enabled: rule.enabled,
      sentCount: rule.sentCount,
    })),
    knowledgeText: knowledgeRows.map((item) => `${item.title}\n${item.body}`).join("\n\n"),
    acceptHi: Object.fromEntries(Label.options.map((label) => [label, accepted[label] ?? NEVER_ACCEPT])) as Record<
      Label,
      number
    >,
  };
}
