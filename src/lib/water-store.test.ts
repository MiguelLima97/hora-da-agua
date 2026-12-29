import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { saveGoal } from "@/lib/goal-store";
import { addEntry, dayView, deleteEntry } from "@/lib/water-store";

let db: Awaited<ReturnType<typeof testDb>>;

beforeAll(async () => {
  db = await testDb();
  await saveGoal(db, "2026-12-27", { weightTenths: 725, mlPerKg: 35 });
});
afterAll(async () => {
  await db.close();
});

describe("registros do dia somam no total", () => {
  test("soma só o dia pedido", async () => {
    await addEntry(db, "2026-12-27", 500);
    await addEntry(db, "2026-12-28", 700);
    await addEntry(db, "2026-12-28", 200);
    const view = await dayView(db, "2026-12-28");
    expect(view?.totalMl).toBe(900);
    expect(view?.goalMl).toBe(2538);
    expect(view?.entries.map((entry) => entry.amountMl).sort()).toEqual([200, 700]);
  });

  test("a hora do registro é a de São Paulo", async () => {
    await db.query(
      "insert into water_entry (day, amount_ml, created_at) values ('2026-12-29', 200, '2026-12-29T12:05:00Z')",
    );
    expect((await dayView(db, "2026-12-29"))?.entries[0].time).toBe("09:05");
  });
});

describe("correção de hoje e ontem, com a meta de cada dia", () => {
  const idOf = async (day: string, amountMl: number) => {
    await addEntry(db, day, amountMl);
    return (await dayView(db, day))!.entries.find((entry) => entry.amountMl === amountMl)!.id;
  };

  test("apaga registro de hoje e de ontem, mas não o de anteontem", async () => {
    const today = "2027-03-10";
    const old = await idOf("2027-03-08", 300);
    expect(await deleteEntry(db, await idOf("2027-03-10", 100), today)).toBe(true);
    expect(await deleteEntry(db, await idOf("2027-03-09", 200), today)).toBe(true);
    expect(await deleteEntry(db, old, today)).toBe(false);
    expect((await dayView(db, "2027-03-08"))?.totalMl).toBe(300);
    expect((await dayView(db, "2027-03-09"))?.totalMl).toBe(0);
    expect((await dayView(db, "2027-03-10"))?.totalMl).toBe(0);
  });

  test("um registro que já foi apagado não vira recusa", async () => {
    const id = await idOf("2027-04-10", 100);
    await deleteEntry(db, id, "2027-04-10");
    expect(await deleteEntry(db, id, "2027-04-10")).toBe(true);
  });

  test("corrigir ontem após mudar o peso muda o total, não a meta", async () => {
    await saveGoal(db, "2027-01-10", { weightTenths: 800, mlPerKg: 35 });
    const id = await idOf("2027-01-09", 700);
    await addEntry(db, "2027-01-09", 200);
    await deleteEntry(db, id, "2027-01-10");
    const yesterday = await dayView(db, "2027-01-09");
    expect([yesterday?.totalMl, yesterday?.goalMl]).toEqual([200, 2538]);
    expect((await dayView(db, "2027-01-10"))?.goalMl).toBe(2800);
  });
});

describe("registro de ontem feito hoje aparece como incluído depois", () => {
  test("o que foi incluído no dia seguinte fica sem hora, no fim da lista", async () => {
    // Em São Paulo: 16:57 do dia 11, 22:40 e 09:00 do dia 10.
    await db.query(
      `insert into water_entry (day, amount_ml, created_at) values
         ('2027-05-10', 100, '2027-05-11T19:57:00Z'),
         ('2027-05-10', 200, '2027-05-11T01:40:00Z'),
         ('2027-05-10', 300, '2027-05-10T12:00:00Z')`,
    );
    const view = await dayView(db, "2027-05-10");
    expect(view?.entries.map((entry) => [entry.amountMl, entry.time])).toEqual([
      [200, "22:40"],
      [300, "09:00"],
      [100, null],
    ]);
  });
});
