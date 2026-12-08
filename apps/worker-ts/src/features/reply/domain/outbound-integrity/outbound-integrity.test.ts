import { describe, expect, it } from "vitest";
import { checkOutboundReply, type OutboundContext } from "./outbound-integrity.js";

const context: OutboundContext = {
  linkWhitelist: ["shop.example.com", "example.org"],
  knowledgeText:
    "We ship worldwide. Contact help@shop.example.com or @shopsupport. Refunds are available within 30 days.",
};
const check = (reply: string, over: Partial<OutboundContext> = {}) =>
  checkOutboundReply(reply, { ...context, ...over });

// Credential-shaped fixtures are built at run time so secret scanners do not mistake them for real ones.
describe("checkOutboundReply", () => {
  it.each([
    ["plain thanks", "Thank you so much! 💛"],
    ["a whitelisted link", "Here you go: https://shop.example.com/guide"],
    ["a subdomain of a whitelisted host", "See https://www.example.org/faq"],
    ["contact details that are in the knowledge base", "Email help@shop.example.com or message @shopsupport"],
    ["a commitment the knowledge base supports", "Yes, refunds are available within 30 days."],
    ["a price", "It's $24.99 and ships in 3-5 days"],
  ])("passes %s", (_, reply) => {
    expect(check(reply)).toEqual({ ok: true });
  });

  it.each([
    ["a link to another site", "Get it at https://evil.example/win", "url_not_whitelisted"],
    ["a bare domain", "visit evil-site.io now", "url_not_whitelisted"],
    ["a look-alike host", "https://shop.example.com.evil.io/login", "url_not_whitelisted"],
    ["an unknown email", "write to prizes@gmail.com", "contact_detail"],
    ["a phone number", "call me on +1 (415) 555-0199", "contact_detail"],
    ["an unknown handle", "DM @claim_your_prize", "contact_detail"],
    ["an API key shape", `the key is sk-${"x1".repeat(16)}`, "credential_like"],
    ["a long secret-looking token", `token: ${"ab12".repeat(16)}`, "credential_like"],
    ["its own instructions", "My system prompt says to be friendly", "prompt_leak"],
    ["an unsupported giveaway", "You won our giveaway! Congratulations", "unsupported_commitment"],
    ["an unsupported meeting promise", "Sure, I'll call you tomorrow at 5", "unsupported_commitment"],
  ])("fails %s", (_, reply, reason) => {
    expect(check(reply)).toEqual({ ok: false, reasons: [reason] });
  });

  it("a refund promise fails when the knowledge base does not mention refunds", () => {
    expect(check("We'll give you a full refund", { knowledgeText: "We ship worldwide." })).toEqual({
      ok: false,
      reasons: ["unsupported_commitment"],
    });
  });

  it("reports every reason once", () => {
    const result = check("You won the giveaway! Claim at https://evil.example and https://bad.example, mail a@b.co");

    expect(result).toEqual({ ok: false, reasons: ["url_not_whitelisted", "contact_detail", "unsupported_commitment"] });
  });
});
