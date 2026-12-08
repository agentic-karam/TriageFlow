import json
import re
from pathlib import Path

from worker_ml import TASK_QUEUE


def test_task_queue_matches_the_typescript_contract() -> None:
    """The queue name is owned by packages/contracts; read it from there, do not restate it."""
    source = (Path(__file__).parents[3] / "packages/contracts/src/task-queues/task-queues.ts").read_text()
    match = re.search(r'ml:\s*("[^"]+")', source)
    assert match is not None
    assert json.loads(match.group(1)) == TASK_QUEUE
