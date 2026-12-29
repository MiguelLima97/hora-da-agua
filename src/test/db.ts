import { PGlite } from "@electric-sql/pglite";
import { applyMigrations } from "../../scripts/migrations.mjs";

const DATE_OID = 1082;

/** Um Postgres novo, em memória, com as migrações. `date` volta como texto, como em `db()`. */
export async function testDb(): Promise<PGlite> {
  const db = new PGlite({ parsers: { [DATE_OID]: (value: string) => value } });
  await applyMigrations(db);
  return db;
}
