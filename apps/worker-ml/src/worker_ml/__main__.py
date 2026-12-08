from worker_ml import TASK_QUEUE

# The Temporal worker is wired in with the first activity; until then this only proves the package runs.
print(f'worker-ml would poll task queue "{TASK_QUEUE}"')
