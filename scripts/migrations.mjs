import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const DIRECTORY = fileURLToPath(new URL("../db/migrations/", import.meta.url));

/**
 * Aplica, em ordem de nome e uma transação por arquivo, as migrações que faltam.
 * `connection` precisa ser uma única conexão: `exec` aceita vários comandos.
 *
 * @param {{
 *   exec: (sql: string) => Promise<unknown>,
 *   query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>,
 * }} connection
 * @param {(name: string) => void} [onApplied]
 * @returns {Promise<string[]>} os arquivos aplicados agora
 */
export async function applyMigrations(connection, onApplied = () => {}) {
  await connection.exec(
    "create table if not exists schema_migration (name text primary key)",
  );
  const { rows } = await connection.query("select name from schema_migration");
  const done = new Set(rows.map((row) => row.name));
  const files = (await readdir(DIRECTORY))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const applied = [];

  for (const name of files) {
    if (done.has(name)) continue;
    const sql = await readFile(DIRECTORY + name, "utf8");
    await connection.exec("begin");
    try {
      await connection.exec(sql);
      await connection.query("insert into schema_migration (name) values ($1)", [name]);
      await connection.exec("commit");
    } catch (error) {
      await connection.exec("rollback");
      throw error;
    }
    applied.push(name);
    onApplied(name);
  }
  return applied;
}
