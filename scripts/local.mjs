/**
 * O app compilado (npm run build) com um Postgres em memória e variáveis falsas.
 * PORT muda a porta do app; FAKE_NOW muda o relógio. Nunca usa o banco de DATABASE_URL.
 */
import { spawn } from "node:child_process";
import { createECDH } from "node:crypto";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
import { applyMigrations } from "./migrations.mjs";

const HOST = "127.0.0.1";
const DB_PORT = 55432;
const root = fileURLToPath(new URL("..", import.meta.url));
const port = process.env.PORT ?? "3000";

if (!existsSync(`${root}/.next/BUILD_ID`)) {
  console.error("Rode `npm run build` antes.");
  process.exit(1);
}
if (process.env.FAKE_NOW && Number.isNaN(Date.parse(process.env.FAKE_NOW))) {
  console.error("FAKE_NOW não é uma data válida.");
  process.exit(1);
}

const database = new PGlite();
await applyMigrations(database);
const server = new PGLiteSocketServer({ db: database, host: HOST, port: DB_PORT, maxConnections: 10 });
await server.start();

// Chaves de notificação descartáveis, novas a cada execução.
const vapid = createECDH("prime256v1");
vapid.generateKeys();

const nodeOptions = [process.env.NODE_OPTIONS];
if (process.env.FAKE_NOW) {
  nodeOptions.push(`--import=${new URL("./fake-clock.mjs", import.meta.url).href}`);
}

const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const app = spawn(process.execPath, [next, "start"], {
  cwd: root,
  stdio: "inherit",
  env: {
    ...process.env,
    PORT: port,
    NODE_OPTIONS: nodeOptions.filter(Boolean).join(" "),
    // Definidas aqui, têm prioridade sobre qualquer arquivo .env.
    DATABASE_URL: `postgres://postgres:postgres@${HOST}:${DB_PORT}/postgres?sslmode=disable`,
    ACCESS_CODE: "codigo-local",
    SESSION_SECRET: "segredo-de-sessao-apenas-local-000000",
    CRON_SECRET: "segredo-do-agendador-local",
    VAPID_PUBLIC_KEY: vapid.getPublicKey("base64url"),
    VAPID_PRIVATE_KEY: vapid.getPrivateKey("base64url"),
    APP_URL: `http://localhost:${port}`,
  },
});

console.log(`Banco local em ${HOST}:${DB_PORT}. Código de acesso: codigo-local`);

async function stop(code) {
  await server.stop().catch(() => {});
  await database.close().catch(() => {});
  process.exit(code);
}

app.on("exit", (code) => stop(code ?? 0));
app.on("error", (error) => {
  console.error(error.message);
  stop(1);
});
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => app.kill(signal));
}
process.on("exit", () => app.kill());
