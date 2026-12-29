import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { addDays, dayInSaoPaulo, hourInSaoPaulo } from "@/lib/time";

describe("dia de São Paulo, qualquer que seja o fuso do servidor", () => {
  test("antes da meia-noite", () => {
    const now = new Date("2026-12-29T02:59:59Z");
    expect(dayInSaoPaulo(now)).toBe("2026-12-28");
    expect(hourInSaoPaulo(now)).toBe(23);
  });

  test("depois da meia-noite", () => {
    const now = new Date("2026-12-29T03:00:00Z");
    expect(dayInSaoPaulo(now)).toBe("2026-12-29");
    expect(hourInSaoPaulo(now)).toBe(0);
  });

  test("addDays na virada de mês e ano", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-03-01", -1)).toBe("2028-02-29");
  });
});

describe("limites no banco: ml por registro, peso e ml por kg", () => {
  let db: Awaited<ReturnType<typeof testDb>>;
  beforeAll(async () => {
    db = await testDb();
  });
  afterAll(async () => {
    await db.close();
  });

  const addWater = (ml: number) =>
    db.query("insert into water_entry (day, amount_ml) values ('2026-12-28', $1)", [ml]);
  const addGoal = (day: string, weightTenths: number, mlPerKg: number) =>
    db.query(
      "insert into goal_setting (effective_on, weight_tenths, ml_per_kg) values ($1, $2, $3)",
      [day, weightTenths, mlPerKg],
    );

  test("volume fora de 1 a 2000 ml é recusado", async () => {
    await expect(addWater(0)).rejects.toThrow("water_entry_amount_ml_check");
    await expect(addWater(2001)).rejects.toThrow("water_entry_amount_ml_check");
    await addWater(1);
    await addWater(2000);
  });

  test("peso fora de 30 a 300 kg é recusado", async () => {
    await expect(addGoal("2026-01-01", 299, 35)).rejects.toThrow("goal_setting_weight_tenths_check");
    await expect(addGoal("2026-01-01", 3001, 35)).rejects.toThrow("goal_setting_weight_tenths_check");
    await addGoal("2026-01-02", 300, 35);
    await addGoal("2026-01-03", 3000, 35);
  });

  test("ml por kg fora de 20 a 60 é recusado", async () => {
    await expect(addGoal("2026-02-01", 700, 19)).rejects.toThrow("goal_setting_ml_per_kg_check");
    await expect(addGoal("2026-02-01", 700, 61)).rejects.toThrow("goal_setting_ml_per_kg_check");
    await addGoal("2026-02-02", 700, 20);
    await addGoal("2026-02-03", 700, 60);
  });
});
