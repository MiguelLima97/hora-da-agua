import { addDays } from "@/lib/time";
import type { Day } from "@/lib/types";

/** Limites de cada registro, do peso e dos ml por kg. Cada `parse` devolve null quando o texto não vale. */

function parseInteger(text: string, min: number, max: number): number | null {
  const trimmed = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return value >= min && value <= max ? value : null;
}

export const parseAmountMl = (text: string) => parseInteger(text, 1, 2000);

export const parseMlPerKg = (text: string) => parseInteger(text, 20, 60);

/** Peso em décimos de kg: aceita vírgula ou ponto, com até uma casa. */
export function parseWeightTenths(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+([.,]\d)?$/.test(trimmed)) return null;
  const tenths = Math.round(Number(trimmed.replace(",", ".")) * 10);
  return tenths >= 300 && tenths <= 3000 ? tenths : null;
}

export function goalMl(weightTenths: number, mlPerKg: number): number {
  return Math.round((weightTenths * mlPerKg) / 10);
}

/** Só hoje e ontem mudam, e nada antes do primeiro dia de uso. */
export function isEditableDay(day: Day, today: Day, firstDay: Day | null): boolean {
  if (firstDay === null || day < firstDay) return false;
  return day === today || day === addDays(today, -1);
}
