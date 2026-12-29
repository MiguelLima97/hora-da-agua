/** Aplica as migrações que faltam no banco de DATABASE_URL. Nunca mostra a URL nem a senha. */
import pg from "pg";
import { verifiedDatabaseUrl } from "./database-url.mjs";
import { applyMigrations } from "./migrations.mjs";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) fail("Defina DATABASE_URL no ambiente antes de migrar. Nada foi feito.");

let parsed;
try {
  parsed = new URL(url);
} catch {
  fail("DATABASE_URL não é uma URL válida. Nada foi feito.");
}
if (!["postgres:", "postgresql:"].includes(parsed.protocol) || !parsed.hostname) {
  fail("DATABASE_URL precisa começar com postgres:// e ter um host. Nada foi feito.");
}

/** Tira de uma mensagem a URL e a senha, como foram escritas e decodificadas. */
function redact(text) {
  let secrets = [url, parsed.password, parsed.searchParams.get("password")];
  try {
    secrets.push(decodeURIComponent(parsed.password));
  } catch {
    // Senha com "%" solto: a forma escrita já está na lista.
  }
  return secrets.filter(Boolean).reduce((out, secret) => out.replaceAll(secret, "***"), text);
}

console.log(`Banco: ${parsed.hostname}`);

let client;
try {
  client = new pg.Client({ connectionString: verifiedDatabaseUrl(url), connectionTimeoutMillis: 15_000 });
  await client.connect();
  const applied = await applyMigrations(
    {
      exec: (sql) => client.query(sql),
      query: (sql, params) => client.query(sql, params),
    },
    (name) => console.log(`Aplicada: ${name}`),
  );
  if (applied.length === 0) console.log("Nada a aplicar");
} catch (error) {
  console.error(redact(`A migração falhou: ${error.code ?? ""} ${error.message}`));
  process.exitCode = 1;
} finally {
  await client?.end().catch(() => {});
}
