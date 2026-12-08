import type {
  Action,
  HoldReason,
  IncomingComment,
  KeywordRule,
  Label,
  PolicySettings,
  ReplySource,
  SafetyFlag,
  Tier,
} from "@triageflow/contracts";
import { decide } from "@triageflow/policy";
import { detectInjection, matchKeywordRule, mentionsIdentity, rulesTier } from "../../../cascade/index.js";
import { checkOutboundReply } from "../../../reply/index.js";

/** What the pipeline needs to know about the account, loaded once per comment. */
export type PipelineContext = {
  creatorPlatformId: string;
  settings: PolicySettings;
  blocklist: readonly string[];
  allowlist: readonly string[];
  keywordRules: readonly (KeywordRule & { sentCount: number })[];
  linkWhitelist: readonly string[];
  knowledgeText: string;
  /** Per label: the classifier confidence at or above which its answer is accepted (spec §4.2). */
  acceptHi: Record<Label, number>;
};

/**
 * Every side effect the pipeline has. In production each of these is a Temporal activity (spec §8.2);
 * the pipeline itself uses no clock, randomness or I/O, so it can run as workflow code.
 */
export type PipelineActivities = {
  loadContext(comment: IncomingComment): Promise<PipelineContext>;
  countDuplicates(comment: IncomingComment): Promise<number>;
  classify(comment: IncomingComment): Promise<{ topLabel: Label; confidence: number; modelVersion: string }>;
  llmBudgetAvailable(accountId: string): Promise<boolean>;
  adjudicate(
    comment: IncomingComment,
    hint: { topLabel: Label; confidence: number },
  ): Promise<{ label: Label; confidence: number; safetyFlags: SafetyFlag[]; keywordRuleId?: string }>;
  generateReply(comment: IncomingComment, label: Label): Promise<string>;
  /** False when this commenter already received this rule's message inside its cooldown. */
  keywordCooldownFree(ruleId: string, authorPlatformId: string, cooldownHours: number): Promise<boolean>;
  acquireReplySlot(accountId: string): Promise<void>;
  wait(ms: number): Promise<void>;
  postReply(comment: IncomingComment, text: string): Promise<void>;
  hideComment(comment: IncomingComment): Promise<void>;
  openHold(
    comment: IncomingComment,
    hold: { reason: HoldReason; suggestedAction?: Action; suggestedReply?: string },
  ): Promise<void>;
  recordOutcome(result: PipelineDecision, comment: IncomingComment): Promise<void>;
};

/** The audit facts for one comment. It never contains comment text. */
export type PipelineDecision = {
  outcome: "decided";
  tierResolved: Tier;
  label: Label;
  confidence: number;
  action: Action;
  replySource?: ReplySource;
  keywordRuleId?: string;
  holdReason?: HoldReason;
  safetyFlags: SafetyFlag[];
  modelVersion?: string;
  llmCalls: number;
};

export type PipelineResult = { outcome: "skipped" } | PipelineDecision;

export async function processComment(
  comment: IncomingComment,
  act: PipelineActivities,
  options: { replyDelayMs: number },
): Promise<PipelineResult> {
  const context = await act.loadContext(comment);
  const rules = rulesTier({
    text: comment.text,
    authorPlatformId: comment.authorPlatformId,
    creatorPlatformId: context.creatorPlatformId,
    blocklist: context.blocklist,
    allowlist: context.allowlist,
    duplicateCount: await act.countDuplicates(comment),
  });

  if (rules.outcome === "skip") return { outcome: "skipped" };

  const enabledRules = context.keywordRules.filter((rule) => rule.enabled);
  const safetyFlags = detectInjection(comment.text);
  // The comment's own arrival time is the clock: workflow code may not read one.
  const matchingRules = enabledRules.map(({ id, keywords, postIds, enabled, activeFrom, activeUntil }) => ({
    id,
    keywords,
    postIds,
    enabled,
    ...(activeFrom ? { activeFrom: new Date(activeFrom) } : {}),
    ...(activeUntil ? { activeUntil: new Date(activeUntil) } : {}),
  }));

  let keywordRuleId = matchKeywordRule(comment.text, matchingRules, {
    postId: comment.platformPostId,
    now: new Date(comment.receivedAt),
  });
  let selectable = enabledRules.map((rule) => rule.id);
  let tierResolved: Tier = "rules";
  let label: Label;
  let confidence = 1;
  let modelVersion: string | undefined;
  let llmCalls = 0;
  let budgetSpent = false;
  let unverifiedToxic = false;

  if (rules.outcome === "resolved") {
    label = rules.label;
  } else {
    const classified = await act.classify(comment);

    tierResolved = "classifier";
    ({ topLabel: label, confidence, modelVersion } = classified);

    // A toxic score on a comment that mentions an identity is never accepted on the classifier's word (spec §4.5).
    const needsSecondOpinion = label === "toxic" && mentionsIdentity(comment.text);

    if (confidence < context.acceptHi[label] || needsSecondOpinion) {
      if (await act.llmBudgetAvailable(comment.accountId)) {
        const adjudicated = await act.adjudicate(comment, classified);

        llmCalls++;
        tierResolved = "llm";
        ({ label, confidence } = adjudicated);
        safetyFlags.push(...adjudicated.safetyFlags.filter((flag) => !safetyFlags.includes(flag)));

        // The model may point at a rule only where the creator switched smart match on; it never supplies text.
        if (keywordRuleId === undefined && adjudicated.keywordRuleId !== undefined) {
          keywordRuleId = adjudicated.keywordRuleId;
          selectable = enabledRules.filter((rule) => rule.smartMatch).map((rule) => rule.id);
        }
      } else {
        budgetSpent = true;
        unverifiedToxic = needsSecondOpinion;
      }
    }
  }

  const decision = decide({
    label,
    safetyFlags,
    settings: context.settings,
    enabledKeywordRuleIds: selectable,
    ...(keywordRuleId === undefined ? {} : { keywordRuleId }),
  });
  const result: PipelineDecision = {
    outcome: "decided",
    tierResolved,
    label,
    confidence,
    action: decision.action,
    safetyFlags,
    llmCalls,
  };

  if (modelVersion !== undefined) result.modelVersion = modelVersion;
  if (decision.hold !== undefined) result.holdReason = decision.hold;

  // With no budget left the unsure label stands, but it may only hide or do nothing (spec §8.2).
  if (budgetSpent && decision.action === "REPLY") result.action = "NONE";

  // The second opinion could not be had: do not hide on a score known to be unreliable for these comments.
  if (unverifiedToxic && decision.action === "HIDE") result.action = "NONE";

  if (result.action === "REPLY" && decision.replySource === "keyword") {
    const rule = enabledRules.find((candidate) => candidate.id === decision.keywordRuleId);

    if (rule && (await act.keywordCooldownFree(rule.id, comment.authorPlatformId, rule.cooldownHours))) {
      // The creator's stored message, exactly. No delay: the point of a keyword is an instant answer.
      const message = rule.messages[rule.sentCount % rule.messages.length] as string;

      if (tierResolved !== "llm") result.tierResolved = "keyword";

      result.replySource = "keyword";
      result.keywordRuleId = rule.id;
      await act.acquireReplySlot(comment.accountId);
      await act.postReply(comment, message);
    } else {
      result.action = "NONE";
    }
  } else if (result.action === "REPLY") {
    const reply = await act.generateReply(comment, label);
    const integrity = checkOutboundReply(reply, {
      linkWhitelist: context.linkWhitelist,
      knowledgeText: context.knowledgeText,
    });

    result.llmCalls++;

    if (integrity.ok) {
      result.replySource = "generated";
      await act.wait(options.replyDelayMs);
      await act.acquireReplySlot(comment.accountId);
      await act.postReply(comment, reply);
    } else {
      result.action = "HOLD";
      result.holdReason = "integrity_check_failed";
      await act.openHold(comment, {
        reason: "integrity_check_failed",
        suggestedAction: "REPLY",
        suggestedReply: reply,
      });
    }
  } else if (result.action === "HIDE") {
    await act.hideComment(comment);

    if (decision.hold) await act.openHold(comment, { reason: decision.hold, suggestedAction: "HIDE" });
  } else if (result.action === "HOLD" && decision.hold) {
    await act.openHold(comment, { reason: decision.hold });
  }

  await act.recordOutcome(result, comment);

  return result;
}
