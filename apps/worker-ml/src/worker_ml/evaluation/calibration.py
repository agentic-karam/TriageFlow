"""Does a confidence of 0.9 mean right nine times in ten? (spec §4.2)"""


def expected_calibration_error(confidences: list[float], correct: list[bool], bins: int = 10) -> float:
    """Weighted mean gap between confidence and accuracy over equal-width bins. 0 is perfectly calibrated."""
    if len(confidences) != len(correct):
        raise ValueError("confidences and correct must be the same length")

    if not confidences:
        return 0.0

    total = 0.0

    for b in range(bins):
        low, high = b / bins, (b + 1) / bins
        members = [i for i, c in enumerate(confidences) if (low < c <= high) or (b == 0 and c == 0.0)]

        if not members:
            continue

        accuracy = sum(correct[i] for i in members) / len(members)
        confidence = sum(confidences[i] for i in members) / len(members)
        total += len(members) / len(confidences) * abs(accuracy - confidence)

    return total
