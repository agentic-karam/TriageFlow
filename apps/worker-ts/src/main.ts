import { TASK_QUEUES } from "@triageflow/contracts";

// The Temporal worker is wired in with the first workflow; until then this only proves the package builds.
console.log(`worker-ts would poll task queue "${TASK_QUEUES.main}"`);
