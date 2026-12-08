/** The most characters of a comment any model or matcher is given (spec §7.2). */
export const MAX_MODEL_INPUT_CHARS = 2000;

// Zero-width characters, the byte-order mark, soft hyphen, and bidirectional controls: invisible, and used to hide text.
const INVISIBLE = /[­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;

/** Makes comment text safe to match and to hand to a model: NFKC, no invisible characters, one space, capped. */
export function normalizeText(text: string): string {
  const clean = text.normalize("NFKC").replace(INVISIBLE, "").replace(/\s+/g, " ").trim();
  const characters = [...clean];

  return characters.length > MAX_MODEL_INPUT_CHARS ? characters.slice(0, MAX_MODEL_INPUT_CHARS).join("") : clean;
}

/** Lower case with accents removed, for comparing words. Apply to text that is already normalised. */
export function foldForMatching(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}
