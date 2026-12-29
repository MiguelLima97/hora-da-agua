import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { tryAccessCode } from "@/lib/access";

const CODE = "codigo-de-teste";
const NOW = new Date("2026-12-28T12:00:00Z");
const minutesLater = (n: number) => new Date(NOW.getTime() + n * 60_000);

let db: Awaited<ReturnType<typeof testDb>>;

beforeAll(async () => {
  process.env.ACCESS_CODE = CODE;
  db = await testDb();
});
beforeEach(async () => {
  await db.query("update access_attempt set failed = 0, locked_until = null");
});
afterAll(async () => {
  await db.close();
});

async function state() {
  const { rows } = await db.query<{ failed: number; locked_until: Date | null }>(
    "select failed, locked_until from access_attempt",
  );
  return rows[0];
}

async function failTimes(n: number) {
  for (let i = 0; i < n; i++) await tryAccessCode(db, "errado", NOW);
}

describe("código de acesso: 5 erros bloqueiam por 15 minutos", () => {
  test("código certo libera e zera os erros", async () => {
    await failTimes(3);
    expect(await tryAccessCode(db, CODE, NOW)).toBe("ok");
    expect(await state()).toEqual({ failed: 0, locked_until: null });
  });

  test("código errado", async () => {
    expect(await tryAccessCode(db, "errado", NOW)).toBe("wrong");
    expect(await tryAccessCode(db, "", NOW)).toBe("wrong");
    expect(await tryAccessCode(db, `${CODE}x`, NOW)).toBe("wrong");
  });

  test("o 5º erro bloqueia por 15 minutos", async () => {
    await failTimes(5);
    expect(await tryAccessCode(db, CODE, NOW)).toBe("locked");
    expect(await tryAccessCode(db, CODE, minutesLater(14))).toBe("locked");
    expect(await tryAccessCode(db, CODE, minutesLater(15))).toBe("ok");
  });

  test("20 tentativas simultâneas: só 5 são comparadas", async () => {
    const results = await Promise.all(
      Array.from({ length: 20 }, () => tryAccessCode(db, "errado", NOW)),
    );
    expect(results.filter((result) => result !== "locked")).toHaveLength(5);
  });
});
