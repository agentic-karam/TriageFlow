"""Train, calibrate, choose thresholds, and report (spec §4.2).

Usage: python -m worker_ml.training.train (--smoke | --data rows.jsonl) --out models/<name>
"""

import argparse
import hashlib
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import joblib
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.pipeline import FeatureUnion, Pipeline

from worker_ml.data.dataset import Row, load_jsonl, time_split
from worker_ml.data.smoke import smoke_rows
from worker_ml.evaluation.calibration import expected_calibration_error

TARGET_PRECISION = 0.95
NEVER_ACCEPT = 1.01  # a threshold no probability reaches: this label always escalates


@dataclass(frozen=True)
class Trained:
    pipeline: Any
    accept_hi: dict[str, float]
    metrics: dict[str, float]
    version: str


def _pipeline(seed: int) -> Any:
    features = FeatureUnion(
        [
            ("word", TfidfVectorizer(analyzer="word", ngram_range=(1, 2), sublinear_tf=True)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True)),
        ]
    )
    # Isotonic calibration over 5 folds; scikit-learn extends it to many classes one-vs-rest and renormalises.
    classifier = CalibratedClassifierCV(
        LogisticRegression(max_iter=1000, random_state=seed), method="isotonic", cv=5
    )

    return Pipeline([("features", features), ("classifier", classifier)])


def choose_accept_hi(labels: list[str], predicted: list[str], confidences: list[float]) -> dict[str, float]:
    """Per predicted label: the lowest confidence where validation precision still meets the target.

    A label that never reaches the target, or was never predicted, gets a threshold nothing can reach.
    """
    thresholds = {}

    for label in sorted(set(labels) | set(predicted)):
        scored = sorted(
            (
                (c, truth == label)
                for truth, guess, c in zip(labels, predicted, confidences, strict=True)
                if guess == label
            ),
            reverse=True,
        )
        best = NEVER_ACCEPT
        right = 0

        for count, (confidence, is_right) in enumerate(scored, start=1):
            right += is_right

            if right / count >= TARGET_PRECISION:
                best = confidence

        thresholds[label] = best

    return thresholds


def _predict(pipeline: Any, texts: list[str]) -> tuple[list[str], list[float]]:
    probabilities = pipeline.predict_proba(texts)
    classes = list(pipeline.classes_)
    top = probabilities.argmax(axis=1)

    return [classes[i] for i in top], [float(row[i]) for row, i in zip(probabilities, top, strict=True)]


def train(rows: list[Row], seed: int = 7) -> Trained:
    training, validation, test = time_split(rows)
    pipeline = _pipeline(seed)

    pipeline.fit([row.text for row in training], [row.label for row in training])

    # Thresholds come from validation data only; the test rows are touched once, for the report.
    val_predicted, val_confidence = _predict(pipeline, [row.text for row in validation])
    accept_hi = choose_accept_hi([row.label for row in validation], val_predicted, val_confidence)

    truth = [row.label for row in test]
    predicted, confidence = _predict(pipeline, [row.text for row in test])
    correct = [a == b for a, b in zip(truth, predicted, strict=True)]
    accepted = [c >= accept_hi.get(p, NEVER_ACCEPT) for p, c in zip(predicted, confidence, strict=True)]
    accepted_correct = [ok for ok, keep in zip(correct, accepted, strict=True) if keep]
    metrics = {
        "train_rows": float(len(training)),
        "validation_rows": float(len(validation)),
        "test_rows": float(len(test)),
        "accuracy": sum(correct) / len(correct),
        "macro_f1": float(f1_score(truth, predicted, average="macro")),
        "expected_calibration_error": expected_calibration_error(confidence, correct),
        "escalation_rate": 1 - sum(accepted) / len(accepted),
        "accepted_precision": sum(accepted_correct) / len(accepted_correct) if accepted_correct else 0.0,
    }
    fingerprint = hashlib.sha256(
        json.dumps([[r.text, r.label, r.created_at] for r in rows]).encode()
    ).hexdigest()[:12]

    return Trained(
        pipeline=pipeline, accept_hi=accept_hi, metrics=metrics, version=f"clf-{fingerprint}-s{seed}"
    )


def save(trained: Trained, out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    joblib.dump(trained.pipeline, out / "model.joblib")
    record = {
        "version": trained.version,
        "accept_hi": trained.accept_hi,
        "metrics": trained.metrics,
        "scikit_learn": sklearn.__version__,
    }
    (out / "model.json").write_text(json.dumps(record, indent=2) + "\n", encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    source = parser.add_mutually_exclusive_group(required=True)
    source.add_argument(
        "--smoke", action="store_true", help="use the invented smoke dataset (not a benchmark)"
    )
    source.add_argument("--data", type=Path, help="a .jsonl file of {text, label, created_at}")
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()

    trained = train(smoke_rows(args.seed) if args.smoke else load_jsonl(args.data), seed=args.seed)

    save(trained, args.out)
    print(f"model {trained.version} written to {args.out}")

    for name, value in trained.metrics.items():
        print(f"  {name:28} {value:.4f}" if value % 1 else f"  {name:28} {int(value)}")

    if args.smoke:
        print(
            "  note: smoke data is invented and trivially separable; the numbers say nothing about real use"
        )


if __name__ == "__main__":
    main()
