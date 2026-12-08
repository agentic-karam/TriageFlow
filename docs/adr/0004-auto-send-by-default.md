# ADR-0004: Auto-send replies by default; narrow HOLD list

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §1.2, §5
- **Supersedes / superseded by:** none

## Context

The product exists to remove work from creators. An approval queue for ordinary replies puts the work back. Some situations are still unsafe to automate: threats, people in crisis, legal or medical claims, and actions that penalise an account.

## Decision

We will post replies directly, with no draft or approval step, for every label whose default action is REPLY. A reply or action is held for the creator only for the five reasons listed in spec §5.3. Adding a sixth reason requires a new ADR.

## Options considered

| Option | For | Against |
|---|---|---|
| Auto-send, narrow HOLD list (chosen) | Delivers the product's promise; holds are rare and meaningful | A bad reply is public before anyone sees it; mitigated by Undo, pacing, and the integrity check |
| Draft everything for approval | Lowest risk per reply | Defeats the purpose; creators stop using it |
| Auto-send with a broad tone or brand filter | Fewer awkward replies | Unpredictable holds; second-guesses the creator's own settings |

## Consequences

Reply quality has to be good enough to post unseen, which raises the bar on the voice profile, the knowledge base, and reply evaluation. Every public action needs a one-tap Undo and an audit entry.

## How we will check it

Policy table tests cover every row of the matrix. Dashboards track hold rate, reply deletion rate, and undo rate; a rising deletion rate is the signal that auto-send is hurting.

## Revisit when

Reply deletion or undo rates exceed an agreed threshold for a sustained period, or platform rules change to require human review.
