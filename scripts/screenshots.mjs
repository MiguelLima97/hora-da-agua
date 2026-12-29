/**
 * Gera as telas de docs/ com dados inventados, no app local (scripts/local.mjs).
 * Antes: `npm run build` e `npx playwright install chromium`.
 */
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import pg from "pg";

const PORT = "3100";
const BASE = `http://localhost:${PORT}`;
// A porta e a senha do banco em memória de scripts/local.mjs.
const DATABASE = "postgres://postgres:postgres@127.0.0.1:55432/postgres?sslmode=disable";
// 15h20 em São Paulo, numa data fixa, para as telas saírem sempre iguais.
const NOW = "2027-03-17T18:20:00Z";
const TODAY = NOW.slice(0, 10);
const OUT = fileURLToPath(new URL("../docs/", import.meta.url));

/** Os ml de cada dia anterior, de ontem para trás, com a hora de São Paulo de cada registro. */
const PAST = [
  [["08:10", 700], ["11:45", 700], ["16:30", 700], [null, 200]],
  [["07:50", 700], ["10:20", 500], ["13:05", 700], ["17:40", 700]],
  [["09:15", 700], ["14:00", 700], ["18:25", 500]],
  [["08:00", 700], ["12:30", 700], ["15:10", 700], ["20:05", 500]],
  [["10:40", 700], ["16:00", 700]],
  [["08:35", 700], ["11:00", 700], ["14:45", 700], ["19:30", 700]],
  [["07:45", 700], ["12:15", 700], ["17:00", 700], ["21:10", 300]],
  [["09:00", 700], ["13:30", 700], ["18:00", 700]],
  [["08:20", 700], ["11:50", 700], ["15:35", 700], ["19:00", 500]],
];
const TODAY_ENTRIES = [["08:05", 700], ["10:30", 200], ["12:40", 700]];

const dayBefore = (n) => {
  const date = new Date(`${TODAY}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - n);
  return date.toISOString().slice(0, 10);
};

async function seed() {
  const client = new pg.Client({ connectionString: DATABASE });
  await client.connect();
  await client.query("insert into goal_setting values ($1, 700, 35)", [dayBefore(PAST.length)]);
  const days = [TODAY_ENTRIES, ...PAST];
  for (const [n, entries] of days.entries()) {
    for (const [time, amount] of entries) {
      // Sem hora: registro incluído hoje para o dia anterior.
      const createdAt = time ? `${dayBefore(n)}T${time}:00-03:00` : `${TODAY}T07:30:00-03:00`;
      await client.query("insert into water_entry (day, amount_ml, created_at) values ($1, $2, $3)", [
        dayBefore(n),
        amount,
        createdAt,
      ]);
    }
  }
  await client.end();
}

async function waitForApp(app) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (app.exitCode !== null) throw new Error("O app local parou antes de responder");
    try {
      if ((await fetch(`${BASE}/entrar`)).ok) return;
    } catch {
      // ainda subindo
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("O app local não respondeu em 60 s");
}

const app = spawn(process.execPath, [fileURLToPath(new URL("./local.mjs", import.meta.url))], {
  stdio: ["ignore", "ignore", "inherit"],
  env: { ...process.env, PORT, FAKE_NOW: NOW },
});
let browser;

try {
  await waitForApp(app);
  await seed();
  await mkdir(OUT, { recursive: true });

  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 390, height: 780 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  });
  // Como o app aberto pelo ícone no iPhone.
  // O navegador sem janela nega notificações: a permissão volta a "ainda não perguntada".
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "standalone", { value: true });
    Object.defineProperty(Notification, "permission", { get: () => "default" });
  });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(NOW));

  const shot = (name) => page.screenshot({ path: `${OUT}${name}.png` });

  await page.goto(`${BASE}/entrar`);
  await page.getByLabel("Código de acesso").fill("codigo-local");
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.getByRole("list", { name: "Registros de hoje" }).waitFor();
  await page.getByRole("region", { name: "Lembretes" }).waitFor();
  await shot("hoje");

  await page.getByRole("link", { name: "Ontem" }).click();
  await page.getByRole("list", { name: "Registros de ontem" }).waitFor();
  await shot("ontem");

  await page.goto(`${BASE}/historico`);
  await page.getByRole("list", { name: "Dias anteriores" }).waitFor();
  await shot("historico");

  await page.goto(`${BASE}/`);
  await page.getByRole("list", { name: "Registros de hoje" }).waitFor();
  await page.getByRole("region", { name: "Lembretes" }).waitFor();
  await context.setOffline(true);
  await page.getByRole("button", { name: "200 ml" }).click();
  await page.getByText("Não registrado. Tente de novo").waitFor();
  await shot("sem-internet");

  console.log(`Telas em ${OUT}`);
} finally {
  await browser?.close();
  app.kill("SIGTERM");
}
