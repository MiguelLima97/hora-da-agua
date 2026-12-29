import { attachDatabasePool } from "@vercel/functions";
import { Pool, types } from "pg";
import { env } from "@/lib/env";
import { verifiedDatabaseUrl } from "../../scripts/database-url.mjs";
import type { Db } from "@/lib/types";

// Sem isto o pg transforma `date` num Date no fuso do processo.
types.setTypeParser(types.builtins.DATE, (value) => value);

let database: Db | undefined;

export function db(): Db {
  if (!database) {
    const pool = new Pool({ connectionString: verifiedDatabaseUrl(env("DATABASE_URL")), max: 3 });
    // Sem ouvinte, a queda de uma conexão ociosa derruba o processo.
    pool.on("error", (error) => console.error("Conexão com o banco perdida:", error.message));
    attachDatabasePool(pool);
    database = pool as Db;
  }
  return database;
}
