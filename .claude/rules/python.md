---
paths:
  - "apps/worker-ml/**/*.py"
  - "ml/**/*.py"
---

# Python

- Python is for the classifier only: training, evaluation, and the inference activities.
- Typed everywhere; `mypy` strict and `ruff` clean.
- Activities are pure functions of their input plus the loaded model version; record the model version in every result.
- Seeds, data versions and thresholds are written to the run record. Thresholds are chosen on validation data only.
