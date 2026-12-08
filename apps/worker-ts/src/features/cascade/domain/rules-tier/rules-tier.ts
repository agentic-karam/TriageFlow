import type { Label } from "@triageflow/contracts";
import { foldForMatching, normalizeText } from "../normalize-text/normalize-text.js";

/** Tier 0 (spec §4.1): deterministic, free, and it never calls anything. */
export type RulesInput = {
  text: string;
  authorPlatformId: string;
  creatorPlatformId: string;
  /** Words, phrases, or `user:<platform id>` entries. */
  blocklist: readonly string[];
  allowlist: readonly string[];
  /** How many recent comments on this account carry the same text; counted by the caller in Redis. */
  duplicateCount: number;
};

export type RulesOutcome =
  | { outcome: "skip" }
  | { outcome: "unresolved" }
  | { outcome: "resolved"; label: Label; rule: string };

const DUPLICATE_FLOOD = 5;
const SHORTENERS = /\b(bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|is\.gd|ow\.ly|rb\.gy|shorturl\.at|t\.ly)\/\S+/;
const CHARACTER_FLOOD = /(.)\1{14,}/u;
const SCAM_TEMPLATES = [
  /\bsend\b.{0,40}\b(btc|eth|bitcoin|ethereum|usdt|crypto)\b.{0,60}\b(get|receive|double)\b/,
  /\b(giveaway|airdrop)\b.{0,60}\b(winner|selected|claim)\b/,
  /\b(selected|chosen)\b.{0,40}\b(giveaway|prize|winner)\b/,
  /\b(dm|message|whatsapp|telegram)\b.{0,30}\b(to claim|for (investment|profit|returns))\b/,
];
// Maintained list (spec §4.1). One word only: anything longer goes to the classifier.
const PRAISE_WORDS = new Set([
  "love",
  "amazing",
  "awesome",
  "beautiful",
  "great",
  "wow",
  "perfect",
  "gorgeous",
  "fire",
  "nice",
]);
const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|️|‍|\s)+$/u;

const userEntry = (id: string) => `user:${id}`;
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const containsPhrase = (folded: string, phrase: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(foldForMatching(phrase))}(?![\\p{L}\\p{N}])`, "u").test(folded);

export function rulesTier(input: RulesInput): RulesOutcome {
  if (input.authorPlatformId === input.creatorPlatformId) return { outcome: "skip" };

  // Emoji-only is judged on the raw text: stripping joiners first would break compound emoji.
  if (EMOJI_ONLY.test(input.text)) return { outcome: "resolved", label: "neutral", rule: "emoji_only" };

  const folded = foldForMatching(normalizeText(input.text));
  const spam = (rule: string): RulesOutcome => ({ outcome: "resolved", label: "spam", rule });

  const author = userEntry(input.authorPlatformId);
  const blocked = input.blocklist.some((entry) =>
    entry.startsWith("user:") ? entry === author : containsPhrase(folded, entry),
  );

  if (blocked) return spam("blocklist");

  if (!input.allowlist.includes(author)) {
    if (SHORTENERS.test(folded)) return spam("link_shortener");
    if (CHARACTER_FLOOD.test(folded)) return spam("character_flood");
    if (SCAM_TEMPLATES.some((template) => template.test(folded))) return spam("scam_template");
    if (input.duplicateCount >= DUPLICATE_FLOOD) return spam("duplicate_flood");
  }

  const word = folded.replace(/[^\p{L}]/gu, "");

  if (!/\s/.test(folded.trim()) && PRAISE_WORDS.has(word))
    return { outcome: "resolved", label: "praise", rule: "single_word_praise" };

  return { outcome: "unresolved" };
}
