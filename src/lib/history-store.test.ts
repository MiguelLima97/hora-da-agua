import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { saveGoal } from "@/lib/goal-store";
import { history } from "@/lib/history-store";
import { addDays } from "@/lib/time";
import { addEntry } from "@/lib/water-store";

const TODAY = "2027-02-10";
const ago = (days: number) => addDays(TODAY, -days);
let db: Awaited<ReturnType<typeof testDb>>;

const goal = (days: number, weightTenths = 725) =>
  saveGoal(db, ago(days), { weightTenths, mlPerKg: 35 });

beforeEach(async () => {
  db = await testDb();
});
afterEach(async () => {
  await db.close();
});

describe("histórico", () => {
  test("mostra os 30 dias anteriores a hoje, de ontem para trás", async () => {
    await goal(35);
    await addEntry(db, TODAY, 700);
    const days = await history(db, TODAY);
    expect(days.map((day) => day.day)).toEqual(Array.from({ length: 30 }, (_, i) => ago(i + 1)));
  });

  test("começa no primeiro dia de uso, com o dia vazio em 0", async () => {
    await goal(3);
    await addEntry(db, ago(3), 700);
    await addEntry(db, ago(1), 500);
    await addEntry(db, ago(1), 200);
    const days = await history(db, TODAY);
    expect(days.map((day) => [day.day, day.totalMl])).toEqual([
      [ago(1), 700],
      [ago(2), 0],
      [ago(3), 700],
    ]);
  });

  test("cada dia tem a meta que valia nele", async () => {
    await goal(3);
    await goal(1, 800);
    await goal(0, 900);
    const days = await history(db, TODAY);
    expect(days.map((day) => day.goalMl)).toEqual([2800, 2538, 2538]);
  });

  test("meta batida quando o total chega a ela", async () => {
    await goal(2);
    await addEntry(db, ago(2), 2000);
    await addEntry(db, ago(2), 537);
    await addEntry(db, ago(1), 2000);
    await addEntry(db, ago(1), 538);
    const days = await history(db, TODAY);
    expect(days.map((day) => [day.totalMl, day.met])).toEqual([
      [2538, true],
      [2537, false],
    ]);
  });
});
