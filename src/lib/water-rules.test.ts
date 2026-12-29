import { describe, expect, test } from "vitest";
import { goalMl, isEditableDay, parseAmountMl, parseMlPerKg, parseWeightTenths } from "@/lib/water-rules";

describe("meta: peso vezes ml por kg", () => {
  test("peso × ml por kg, arredondado para o ml inteiro", () => {
    expect(goalMl(725, 35)).toBe(2538);
    expect(goalMl(800, 35)).toBe(2800);
  });
});

describe("limites de ml por registro, peso e ml por kg", () => {
  test("peso: 30 a 300 kg, até uma casa, com vírgula ou ponto", () => {
    expect(["30", "300", "72,5", "72.5", " 80 "].map(parseWeightTenths)).toEqual([
      300, 3000, 725, 725, 800,
    ]);
    for (const text of ["29,9", "300,1", "72,55", "setenta", "", "1e2"]) {
      expect(parseWeightTenths(text), text).toBeNull();
    }
  });

  test("ml por kg: inteiro de 20 a 60", () => {
    expect(["20", "60"].map(parseMlPerKg)).toEqual([20, 60]);
    for (const text of ["19", "61", "35,5", "", "3e1"]) {
      expect(parseMlPerKg(text), text).toBeNull();
    }
  });

  test("quantidade: inteiro de 1 a 2000 ml", () => {
    expect(["1", "2000"].map(parseAmountMl)).toEqual([1, 2000]);
    for (const text of ["0", "2001", "1,5", "1.5", "", "-1", "1e3"]) {
      expect(parseAmountMl(text), text).toBeNull();
    }
  });
});

describe("correção: só hoje e ontem, nunca antes do primeiro uso", () => {
  test("dias editáveis: só hoje e ontem", () => {
    const days = ["2026-02-27", "2026-02-28", "2026-03-01", "2026-03-02"];
    expect(days.map((day) => isEditableDay(day, "2026-03-01", "2026-01-01"))).toEqual([
      false, true, true, false,
    ]);
  });

  test("ontem antes do primeiro dia não é editável", () => {
    expect(isEditableDay("2026-12-28", "2026-12-29", "2026-12-29")).toBe(false);
    expect(isEditableDay("2026-12-29", "2026-12-29", "2026-12-29")).toBe(true);
    expect(isEditableDay("2026-12-29", "2026-12-29", null)).toBe(false);
  });
});
