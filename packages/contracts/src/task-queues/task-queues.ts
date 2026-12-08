/** Temporal task queues: one per worker language (ADR-0002). */
export const TASK_QUEUES = { main: "main-ts", ml: "ml-python" } as const;
