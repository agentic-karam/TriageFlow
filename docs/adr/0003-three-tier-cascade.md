# ADR-0003: Three-tier moderation cascade with calibrated routing

- **Status:** Accepted
- **Date:** 2026-12-07
- **Deciders:** Karamveer Singh
- **Spec sections affected:** §4, §10
- **Supersedes / superseded by:** none

## Context

Sending every comment to an LLM is accurate and expensive. Keyword rules are cheap and wrong on anything subtle. Most comments are easy; a minority are ambiguous.

## Decision

We will resolve comments with rules first, then a calibrated logistic-regression classifier, and send only comments between the classifier's `reject_lo` and `accept_hi` thresholds to Claude. Thresholds are tuned from the calibration curve to minimise LLM calls subject to quality floors.

## Options considered

| Option | For | Against |
|---|---|---|
| Rules → classifier → LLM (chosen) | Cost follows difficulty; each tier measurable | Three things to maintain; depends on calibration quality |
| LLM only | Simplest; strong quality | Cost scales with volume; slower |
| Classifier only | Cheapest | Misses sarcasm and context; identity-term false positives |
| Small fine-tuned transformer in place of LR | Higher ceiling | Heavier to train and serve; less transparent; premature |

## Consequences

The benchmark must report all three scenarios on every model or prompt change. Calibration error becomes a first-class metric.

## How we will check it

`eval-gate.yml` publishes F1, subgroup false-positive rate, LLM call rate, and cost per 10,000 comments for ML-only, LLM-only, and hybrid, and enforces the promotion gates in spec §9.3.

## Revisit when

The hybrid's quality trails LLM-only by more than the agreed tolerance, or model prices fall far enough that LLM-only is within budget.
