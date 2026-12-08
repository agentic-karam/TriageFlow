import math
import re
from pathlib import Path

import pytest

from worker_ml.data.dataset import LABELS, Row, load_jsonl, time_split
from worker_ml.data.smoke import smoke_rows
from worker_ml.evaluation.calibration import expected_calibration_error
from worker_ml.inference.classify import Classifier
from worker_ml.training.train import NEVER_ACCEPT, choose_accept_hi, save, train

CONTRACT = Path(__file__).parents[3] / "packages/contracts/src/label/label.ts"


def test_labels_match_the_typescript_contract() -> None:
    declared = re.search(r"z\.enum\(\[(.*?)\]\)", CONTRACT.read_text(encoding="utf-8"), re.S)

    assert declared is not None
    assert tuple(re.findall(r'"(\w+)"', declared.group(1))) == LABELS


def test_time_split_never_trains_on_the_future() -> None:
    rows = [
        Row(text=str(i), label="neutral", created_at=f"2026-01-01T00:{i:02d}:00") for i in reversed(range(40))
    ]
    training, validation, test = time_split(rows)

    assert (len(training), len(validation), len(test)) == (28, 6, 6)
    assert max(r.created_at for r in training) < min(r.created_at for r in validation)
    assert max(r.created_at for r in validation) < min(r.created_at for r in test)


def test_unknown_labels_are_refused(tmp_path: Path) -> None:
    path = tmp_path / "rows.jsonl"
    path.write_text('{"text": "x", "label": "angry", "created_at": "2026-01-01"}\n', encoding="utf-8")

    with pytest.raises(ValueError, match="unknown label 'angry'"):
        load_jsonl(path)


def test_calibration_error_is_zero_when_confidence_equals_accuracy() -> None:
    assert expected_calibration_error([0.75] * 4, [True, True, True, False]) == pytest.approx(0.0)


def test_calibration_error_measures_overconfidence() -> None:
    # Always 95% sure, right half the time: off by 0.45.
    assert expected_calibration_error([0.95] * 10, [True, False] * 5) == pytest.approx(0.45)
    # Two bins, weighted by size: 0.8*|1.0-0.9| + 0.2*|0.0-0.6| = 0.20.
    assert expected_calibration_error([0.9] * 8 + [0.6] * 2, [True] * 8 + [False] * 2) == pytest.approx(0.20)


def test_accept_threshold_is_the_lowest_confidence_that_keeps_precision() -> None:
    labels = ["spam", "spam", "spam", "neutral", "spam"]
    predicted = ["spam"] * 5
    confidences = [0.99, 0.97, 0.95, 0.90, 0.80]

    # Precision is 1.0 down to 0.95 and falls to 0.75 once the wrong 0.90 is included.
    assert choose_accept_hi(labels, predicted, confidences)["spam"] == 0.95


def test_a_label_that_is_never_precise_enough_always_escalates() -> None:
    thresholds = choose_accept_hi(["neutral", "toxic"], ["toxic", "toxic"], [0.9, 0.8])

    assert thresholds["toxic"] == NEVER_ACCEPT
    assert thresholds["neutral"] == NEVER_ACCEPT


@pytest.fixture(scope="module")
def trained():  # type: ignore[no-untyped-def]
    return train(smoke_rows())


def test_training_reports_every_metric_and_a_threshold_per_label(trained) -> None:  # type: ignore[no-untyped-def]
    assert set(trained.accept_hi) == set(LABELS)
    assert {
        "accuracy",
        "macro_f1",
        "expected_calibration_error",
        "escalation_rate",
        "accepted_precision",
    } <= set(trained.metrics)
    assert all(
        0.0 <= trained.metrics[m] <= 1.0
        for m in ("accuracy", "macro_f1", "expected_calibration_error", "escalation_rate")
    )
    assert trained.metrics["train_rows"] + trained.metrics["validation_rows"] + trained.metrics[
        "test_rows"
    ] == len(smoke_rows())


def test_the_version_names_the_data_and_the_seed(trained) -> None:  # type: ignore[no-untyped-def]
    assert train(smoke_rows()).version == trained.version
    assert train(smoke_rows(seed=8), seed=8).version != trained.version


def test_a_saved_model_classifies_a_batch_in_the_contract_shape(trained, tmp_path: Path) -> None:  # type: ignore[no-untyped-def]
    save(trained, tmp_path)

    classifier = Classifier.load(tmp_path)
    results = classifier.classify(["what lens did you use?", "earn $500 a day from home, dm me"])

    assert [r["topLabel"] for r in results] == ["question", "spam"]

    for result in results:
        assert set(result) == {"labelScores", "topLabel", "confidence", "modelVersion"}
        assert set(result["labelScores"]) == set(LABELS)
        assert math.isclose(sum(result["labelScores"].values()), 1.0, abs_tol=1e-6)
        assert result["confidence"] == result["labelScores"][result["topLabel"]]
        assert result["modelVersion"] == trained.version

    assert classifier.classify([]) == []
