import { foldForMatching, normalizeText } from "../normalize-text/normalize-text.js";

/** The parts of a creator's keyword rule the matcher needs (spec §4.6, ADR-0021). */
export type KeywordRuleForMatching = {
  id: string;
  keywords: readonly string[];
  /** Empty means the whole account. */
  postIds: readonly string[];
  enabled: boolean;
  activeFrom?: Date;
  activeUntil?: Date;
};

// Scripts written without spaces between words: a keyword in one of these matches anywhere in the text.
const NO_WORD_SPACES = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function contains(foldedText: string, keyword: string): boolean {
  const folded = foldForMatching(normalizeText(keyword));

  if (folded === "") return false;
  if (NO_WORD_SPACES.test(folded)) return foldedText.includes(folded);

  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(folded)}(?![\\p{L}\\p{N}])`, "u").test(foldedText);
}

/**
 * Returns the id of the rule a comment triggers, or undefined. No model is involved.
 * A rule scoped to this post beats an account-wide one; then the longest matching keyword wins; then the lowest id.
 */
export function matchKeywordRule(
  text: string,
  rules: readonly KeywordRuleForMatching[],
  context: { postId: string; now: Date },
): string | undefined {
  const foldedText = foldForMatching(normalizeText(text));

  let best: { id: string; scoped: boolean; length: number } | undefined;

  for (const rule of rules) {
    if (!rule.enabled) continue;
    if (rule.activeFrom && context.now < rule.activeFrom) continue;
    if (rule.activeUntil && context.now > rule.activeUntil) continue;

    const scoped = rule.postIds.length > 0;

    if (scoped && !rule.postIds.includes(context.postId)) continue;

    const length = Math.max(0, ...rule.keywords.filter((k) => contains(foldedText, k)).map((k) => k.trim().length));

    if (length === 0) continue;

    const better =
      !best || (scoped !== best.scoped ? scoped : length !== best.length ? length > best.length : rule.id < best.id);

    if (better) best = { id: rule.id, scoped, length };
  }

  return best?.id;
}
