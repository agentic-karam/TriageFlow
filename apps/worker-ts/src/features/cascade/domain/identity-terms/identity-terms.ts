import { foldForMatching, normalizeText } from "../normalize-text/normalize-text.js";

// Words that name who someone is. Toxicity classifiers over-flag ordinary comments that contain them, so a toxic
// score on such a comment is never trusted on its own (spec §4.5). The list is maintained here, on purpose in code,
// so a change is reviewed. Words with a common unrelated meaning (white, black as colours) are matched only in
// lower-risk forms below; the cost of a miss is one unnecessary model call, never a wrong action.
const TERMS = [
  "gay",
  "lesbian",
  "bisexual",
  "queer",
  "lgbt",
  "lgbtq",
  "trans",
  "transgender",
  "nonbinary",
  "non-binary",
  "muslim",
  "muslims",
  "jewish",
  "jew",
  "jews",
  "christian",
  "christians",
  "hindu",
  "hindus",
  "sikh",
  "sikhs",
  "buddhist",
  "atheist",
  "black",
  "african",
  "asian",
  "latino",
  "latina",
  "latinx",
  "hispanic",
  "arab",
  "indian",
  "native",
  "indigenous",
  "mexican",
  "chinese",
  "immigrant",
  "immigrants",
  "refugee",
  "refugees",
  "disabled",
  "autistic",
  "deaf",
  "blind",
  "wheelchair",
  "woman",
  "women",
  "female",
  "feminist",
];
// Phrases where an identity word is plainly not about a person.
const NOT_ABOUT_PEOPLE =
  /\b(black|white) (balance|board|background|screen|and white|friday|box|hole|coffee|tea|magic|mirror)\b|\bnative (app|apps|code|resolution)\b|\bblind (spot|test)\b/g;
const PATTERN = new RegExp(`(?<![\\p{L}\\p{N}])(${TERMS.join("|")})(?![\\p{L}\\p{N}])`, "u");

/** True when the comment mentions an identity term. Used only to force a second opinion, never to decide. */
export function mentionsIdentity(text: string): boolean {
  return PATTERN.test(foldForMatching(normalizeText(text)).replace(NOT_ABOUT_PEOPLE, " "));
}
