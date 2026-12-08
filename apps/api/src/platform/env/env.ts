import { z } from "zod";

// The only place this app reads the environment (ADR-0016). Every variable is declared here and in .env.example.
// Credentials have no default: a missing one stops the process at start.
const Env = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8080),
  REDIS_URL: z.url(),
  META_APP_SECRET: z.string().min(16),
  META_VERIFY_TOKEN: z.string().min(16),
});

export type Env = z.infer<typeof Env>;

/** Throws with the names of the missing or invalid variables, never their values. */
export function loadEnv(source: Record<string, string | undefined>): Env {
  const parsed = Env.safeParse(source);

  if (parsed.success) return parsed.data;

  const names = [...new Set(parsed.error.issues.map((issue) => issue.path.join(".")))].join(", ");

  throw new Error(`Invalid or missing environment variables: ${names}. See .env.example.`);
}
