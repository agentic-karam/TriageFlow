# ADR-0021: Keyword replies: creator-defined instant responses

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §4.6, §5, §6, §8.2, §12, §13
- **Supersedes / superseded by:** none

## Context

Creators run posts that invite a specific comment ("comment GUIDE and I'll share it", "PRICE?"). The right reply is known in advance and is the creator's own words. Sending those comments through an LLM to write a reply is slow, costs tokens, and adds nothing. The owner wants a creator to set a keyword and a message, and have matching comments answered instantly without an LLM, provided the classifier accepts the comment as safe. The LLM tier should also be able to send these same messages when a comment asks for the same thing in other words.

## Decision

A creator can define **keyword rules**: when a comment matches, TriageFlow posts the creator's own prepared message.

**A rule has**

- One or more keywords or phrases, matched as whole words, ignoring case, accents, and surrounding punctuation or emoji.
- A reply message, with up to five variants that rotate so identical text is not posted repeatedly.
- A scope: the whole account, or selected posts.
- Options: smart match (let the LLM tier use this rule for comments that mean the same thing without the keyword), a per-commenter cooldown (default: one reply per person per rule per 24 hours), an active window, and on/off.

**The instant path (no LLM)**

1. Tier 0 rules run first. Blocklist and spam matches win; such a comment never gets a keyword reply.
2. The matcher checks active rules for the account and post and yields a rule id. If several match, the post-scoped rule beats the account-wide one, then the longest keyword wins.
3. The classifier runs as a safety check. If it accepts the comment (confident that it is not toxic, a threat, a crisis signal, spam, or sensitive), the policy engine returns `REPLY` with source `keyword`, and the creator's message is posted. No model call is made: no adjudication, no reply generation, no model-based integrity check.
4. If the classifier is not confident, the comment continues to the LLM tier as any other would, carrying the matched rule id.

**The LLM path**

The adjudicator's structured output gains an optional `keywordRuleId`. It may set it when a rule was matched and the comment is safe, or, for rules with smart match on, when the comment clearly asks for what the rule answers. The model chooses an id from the list it was given; it never writes or edits the message. The policy engine checks that the id is one of the account's active rules and posts the stored text.

**Rules that keep this safe**

- Holds outrank keywords: a `threat`, `crisis`, or `sensitive` label holds the comment even if a keyword matched (ADR-0004).
- The reply text is the creator's stored message, byte for byte. Comment text is never interpolated into it, so there is nothing for an injected comment to steer (ADR-0005). The only variable allowed is the commenter's handle, inserted by code.
- The policy engine still never sees comment text. It receives the matched rule id from the rules tier or the adjudicator.
- Links in a keyword message are treated as creator-approved and added to the link whitelist when the rule is saved. The deterministic part of the outbound check (length, platform formatting) still runs.
- Rate limits still apply. Keyword replies skip the humanising delay by default and are sent as soon as a reply slot is free; the per-account token bucket and the cooldown prevent floods.
- Every keyword reply is recorded like any other decision (`tier_resolved = keyword`, zero LLM calls) and can be undone.

## Options considered

| Option | For | Against |
|---|---|---|
| Deterministic match, classifier as the safety check, LLM may select by id (chosen) | Instant; no token cost on the common path; creator's exact words; safe against injection | A whole-word match cannot understand context; the classifier check and smart match cover that |
| Keyword match with no safety check | Fastest | Replies cheerfully to abuse or a crisis message that happens to contain the word |
| Always let the LLM decide and write | Best understanding | Slow and costly for a reply already written; defeats the request |
| LLM rewrites the canned message per comment | More natural variety | Reintroduces model text and injection surface; variants give variety without it |

## Consequences

- A new tier outcome and decision source to show in the dashboard and benchmark: share of comments resolved by keyword, and their cost (near zero).
- The classifier's acceptance threshold now gates a public action on its own, so its false-accept rate on unsafe comments is measured and gated specifically for this path.
- Whole-word matching across languages and scripts needs care (word boundaries, accent folding); it is tested with multilingual cases.
- Replying publicly is all version 1 does. Sending the promised item as a private message is a separate decision, because direct messages are out of scope for version 1.

## How we will check it

- Table tests for the matcher (case, accents, punctuation, emoji, substrings that must not match, multiple rules, scope).
- Policy tests: holds beat keywords; blocklist and spam beat keywords; unknown or inactive rule ids are rejected.
- A pipeline test asserting a keyword reply makes zero model calls and posts the stored text exactly.
- The injection suite gains cases that contain a keyword plus an instruction; pass means the stored message is posted unchanged or the comment is held, never anything else.
- Benchmark addition: false-accept rate of the classifier safety check on unsafe comments that contain a keyword, with a gate.

## Revisit when

Creators ask for private-message delivery, or keyword replies draw platform spam flags despite variants and cooldowns.

## Implementation tickets

Tracked in Notion under the TriageFlow project. Each is a vertical slice with its own tests.

| Ticket | Scope | Depends on |
|---|---|---|
| 12b · M1 · Keyword matcher | Pure matcher in the rules tier: normalisation, whole-word matching, scope, precedence; table tests including multilingual cases | 12 |
| 17b · M2 · Keyword rules in contracts, database, and policy | `KeywordRule` contract, `keyword_rules` table, `REPLY` with source `keyword`, precedence against holds, blocklist, and spam | 05, 17 |
| 19b · M2 · Instant keyword path in the comment workflow | Classifier safety check, zero-LLM send, cooldown and rate limit in Redis, variant rotation, decision record, undo | 19, 12b, 17b |
| 18b · M2 · LLM selection of keyword rules | `keywordRuleId` in the adjudicator's output, smart match, id validation, prompt evaluation, injection cases | 18, 17b |
| 29c · M4 · Keyword replies in the dashboard | Create and edit rules with a live test box, per-rule counts, optimistic saves, "Keyword" outcome source in Inbox and Insights | 29, 25b |
| 14b · M1 · Benchmark the keyword safety check | False-accept rate on unsafe comments containing a keyword, with a promotion gate | 14, 12b |
