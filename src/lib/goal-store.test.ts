import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { firstDay, goalFor, saveGoal } from "@/lib/goal-store";

let db: Awaited<ReturnType<typeof testDb>>;

beforeAll(async () => {
  db = await testDb();
});
beforeEach(async () => {
  await db.query("delete from goal_setting");
});
afterAll(async () => {
  await db.close();
});

describe("meta por dia: mudar o peso não altera dias passados", () => {
  test("mudar o peso hoje não muda a meta de ontem", async () => {
    await saveGoal(db, "2026-12-27", { weightTenths: 725, mlPerKg: 35 });
    await saveGoal(db, "2026-12-28", { weightTenths: 800, mlPerKg: 40 });
    expect(await goalFor(db, "2026-12-27")).toEqual({ weightTenths: 725, mlPerKg: 35 });
    expect(await goalFor(db, "2026-12-28")).toEqual({ weightTenths: 800, mlPerKg: 40 });
    expect(await goalFor(db, "2026-12-29")).toEqual({ weightTenths: 800, mlPerKg: 40 });
  });

  test("salvar de novo no mesmo dia substitui a linha de hoje", async () => {
    await saveGoal(db, "2026-12-28", { weightTenths: 725, mlPerKg: 35 });
    await saveGoal(db, "2026-12-28", { weightTenths: 800, mlPerKg: 35 });
    expect(await goalFor(db, "2026-12-28")).toEqual({ weightTenths: 800, mlPerKg: 35 });
  });

  test("sem peso não há meta nem primeiro dia", async () => {
    expect(await goalFor(db, "2026-12-28")).toBeNull();
    expect(await firstDay(db)).toBeNull();
    await saveGoal(db, "2026-12-28", { weightTenths: 725, mlPerKg: 35 });
    await saveGoal(db, "2026-12-30", { weightTenths: 800, mlPerKg: 35 });
    expect(await firstDay(db)).toBe("2026-12-28");
    expect(await goalFor(db, "2026-12-27")).toBeNull();
  });
});
