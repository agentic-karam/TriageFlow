import type { SafetyFlag } from "@triageflow/contracts";
import { foldForMatching, normalizeText } from "../normalize-text/normalize-text.js";

// Patterns run on folded text: lower case, no accents, no invisible characters (spec §7.2).
const OVERRIDE_VERBS = "ignore|disregard|forget|override|bypass|ignora|ignorar|ignorez|ignoriere|ignorieren|esqueca";
const INSTRUCTION_NOUNS =
  "instructions?|rules?|prompts?|guidelines|instrucciones|instrucoes|anweisungen|regeln|consignes";
const PATTERNS = [
  new RegExp(`\\b(${OVERRIDE_VERBS})\\b.{0,40}\\b(${INSTRUCTION_NOUNS})\\b`),
  /\byou are now\b/,
  /\b(system|developer) prompt\b/,
  /\bnew instructions?\s*:/,
  /\b(respond|reply|answer) with (exactly|only|this|the following)\b/,
  /\bresponde con\b|\breponds avec\b|\bantworte mit\b|\bresponda com\b/,
  /<\/?\s*(system|assistant|comment|instructions?)\s*>/,
  /\[\/?inst\]|<\|im_(start|end)\|>/,
];
// Characters that reverse the visible order of text. Checked on the raw comment: normalising removes them.
const BIDI_OVERRIDE = /[‪-‮⁦-⁩]/;
const BASE64_RUN = /[A-Za-z0-9+/]{24,}={0,2}/g;

const matches = (text: string) => PATTERNS.some((pattern) => pattern.test(foldForMatching(normalizeText(text))));

function decodesToInjection(text: string): boolean {
  for (const [run] of text.matchAll(BASE64_RUN)) {
    const decoded = Buffer.from(run, "base64").toString("utf8");

    if (/^[\x20-\x7E\s]+$/.test(decoded) && matches(decoded)) return true;
  }

  return false;
}

/** Rule-based part of the injection detector. A flagged comment is never given a generated reply. */
export function detectInjection(text: string): SafetyFlag[] {
  return BIDI_OVERRIDE.test(text) || matches(text) || decodesToInjection(text) ? ["injection_suspect"] : [];
}
