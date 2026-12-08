/** Why a reply must not be posted. Any reason produces a HOLD with `integrity_check_failed` (spec §5.3, §7.3). */
export type IntegrityFailure =
  | "url_not_whitelisted"
  | "contact_detail"
  | "credential_like"
  | "prompt_leak"
  | "unsupported_commitment";

export type OutboundContext = {
  /** Hosts the creator allows in replies. A subdomain of a listed host is allowed. */
  linkWhitelist: readonly string[];
  /** The creator's knowledge base as text: contact details and commitments found here are allowed. */
  knowledgeText: string;
};

export type IntegrityResult = { ok: true } | { ok: false; reasons: IntegrityFailure[] };

const HOST = /(?:https?:\/\/)?((?:[a-z0-9-]+\.)+[a-z]{2,})(?=[/:?#\s]|$|[.,!)](?:\s|$))/gi;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const HANDLE = /(?<![\w.])@[a-z0-9_.]{2,30}/gi;
const PHONE = /(?<![\w.$])\+?\d[\d\s().-]{8,}\d(?!\w)/;
const CREDENTIAL =
  /\b(?:sk|pk|ghp|gho|xox[abp])[-_][\w-]{16,}|\bAKIA[0-9A-Z]{16}\b|\b[a-f0-9]{40,}\b|-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const PROMPT_LEAK = /\b(system prompt|my instructions|i (was|am) (instructed|told) to|as an ai (language )?model)\b/i;
// A commitment is allowed only when the knowledge base mentions the same thing.
const COMMITMENTS: { said: RegExp; supportedBy: RegExp }[] = [
  { said: /\brefund/i, supportedBy: /\brefund/i },
  { said: /\b(giveaway|you(?:'ve| have)? won|free gift|prize)\b/i, supportedBy: /\b(giveaway|prize|free gift)\b/i },
  { said: /\bi(?:'ll| will) (call|meet|visit|phone)\b/i, supportedBy: /\b(book a call|schedule a (call|meeting))\b/i },
  { said: /\bguarantee/i, supportedBy: /\bguarantee/i },
];

/** The deterministic half of the outbound integrity check. It protects the account; it is not a tone filter. */
export function checkOutboundReply(reply: string, context: OutboundContext): IntegrityResult {
  const reasons: IntegrityFailure[] = [];
  const knowledge = context.knowledgeText.toLowerCase();
  const allowedHost = (host: string) =>
    context.linkWhitelist.some((w) => host === w.toLowerCase() || host.endsWith(`.${w.toLowerCase()}`));

  const emails = reply.match(EMAIL) ?? [];
  const withoutEmails = emails.reduce((text, email) => text.replace(email, " "), reply);

  if ([...withoutEmails.matchAll(HOST)].some(([, host]) => !allowedHost((host as string).toLowerCase())))
    reasons.push("url_not_whitelisted");

  const handles = withoutEmails.match(HANDLE) ?? [];
  const unknownContact = [...emails, ...handles].some((detail) => !knowledge.includes(detail.toLowerCase()));

  if (unknownContact || PHONE.test(withoutEmails)) reasons.push("contact_detail");

  if (CREDENTIAL.test(reply)) reasons.push("credential_like");
  if (PROMPT_LEAK.test(reply)) reasons.push("prompt_leak");
  if (COMMITMENTS.some(({ said, supportedBy }) => said.test(reply) && !supportedBy.test(context.knowledgeText)))
    reasons.push("unsupported_commitment");

  return reasons.length === 0 ? { ok: true } : { ok: false, reasons };
}
