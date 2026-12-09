import postgres from "postgres";
import { applyMigrations } from "../../migrate/migrate.js";

// The local Postgres from `make dev`: loopback only, trust auth, so this URL holds no secret.
const SERVER = "postgres://postgres@127.0.0.1:5432";

/** A fresh, migrated database for one integration test file, and the call that removes it. */
export async function createTestDatabase(name: string): Promise<{ url: string; drop: () => Promise<void> }> {
  const database = `tf_test_${name}_${process.pid}`;
  const admin = postgres(`${SERVER}/postgres`, { max: 1, onnotice: () => {} });

  await admin.unsafe(`create database ${database}`);
  await applyMigrations(`${SERVER}/${database}`);

  return {
    url: `${SERVER}/${database}`,
    drop: async () => {
      await admin.unsafe(`drop database if exists ${database} with (force)`);
      await admin.end();
    },
  };
}
