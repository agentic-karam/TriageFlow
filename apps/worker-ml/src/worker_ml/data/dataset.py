"""Labelled comments and the time-based split (spec §4.2, §9)."""

import json
from dataclasses import dataclass
from pathlib import Path

LABELS = ("praise", "question", "feedback", "neutral", "spam", "toxic", "threat", "crisis", "sensitive")


@dataclass(frozen=True)
class Row:
    text: str
    label: str
    created_at: str  # ISO 8601; only its order matters


def load_jsonl(path: Path) -> list[Row]:
    """One JSON object per line: `text`, `label`, `created_at`. An unknown label is an error, not a skip."""
    rows = []

    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if not line.strip():
            continue

        record = json.loads(line)

        if record["label"] not in LABELS:
            raise ValueError(f"{path}:{number}: unknown label {record['label']!r}")

        rows.append(Row(text=record["text"], label=record["label"], created_at=record["created_at"]))

    return rows


def time_split(
    rows: list[Row], validation: float = 0.15, test: float = 0.15
) -> tuple[list[Row], list[Row], list[Row]]:
    """Oldest rows train, then validation, newest test: nothing from the future leaks into training."""
    ordered = sorted(rows, key=lambda row: row.created_at)
    n_test = int(len(ordered) * test)
    n_validation = int(len(ordered) * validation)
    n_train = len(ordered) - n_validation - n_test

    return ordered[:n_train], ordered[n_train : n_train + n_validation], ordered[n_train + n_validation :]
