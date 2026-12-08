"""Tier 1 inference (spec §4.2).

classifyComments(batch) -> [{labelScores, topLabel, confidence, modelVersion}]
"""

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any, TypedDict

import joblib


class Classified(TypedDict):
    labelScores: dict[str, float]
    topLabel: str
    confidence: float
    modelVersion: str


@dataclass(frozen=True)
class Classifier:
    pipeline: Any
    version: str
    accept_hi: dict[str, float]

    @classmethod
    def load(cls, directory: Path) -> "Classifier":
        """Loads a model directory written by training.

        Only load artifacts this project produced: joblib can run code while loading.
        """
        record = json.loads((directory / "model.json").read_text(encoding="utf-8"))

        return cls(
            pipeline=joblib.load(directory / "model.joblib"),
            version=record["version"],
            accept_hi=record["accept_hi"],
        )

    def classify(self, texts: list[str]) -> list[Classified]:
        """Takes a batch, so the workflow can micro-batch later without a contract change. Never logs text."""
        if not texts:
            return []

        classes = [str(c) for c in self.pipeline.classes_]
        results: list[Classified] = []

        for row in self.pipeline.predict_proba(texts):
            scores = {label: float(p) for label, p in zip(classes, row, strict=True)}
            top = max(scores, key=lambda label: scores[label])

            results.append(
                {
                    "labelScores": scores,
                    "topLabel": top,
                    "confidence": scores[top],
                    "modelVersion": self.version,
                }
            )

        return results
