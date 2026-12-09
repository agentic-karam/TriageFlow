import { drizzle } from "drizzle-orm/postgres-js";

/** A pooled connection. Close it with `database.$client.end()`. */
export function connectDatabase(databaseUrl: string) {
  return drizzle(databaseUrl);
}

export type Database = ReturnType<typeof connectDatabase>;
