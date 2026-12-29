"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { firstDay, saveGoal } from "@/lib/goal-store";
import { requireSession } from "@/lib/session";
import { dayInSaoPaulo } from "@/lib/time";
import type { ActionResult } from "@/lib/types";
import {
  isEditableDay,
  parseAmountMl,
  parseMlPerKg,
  parseWeightTenths,
} from "@/lib/water-rules";
import { addEntry, deleteEntry } from "@/lib/water-store";

const BAD_AMOUNT: ActionResult = { ok: false, message: "Digite um número inteiro de 1 a 2000 ml" };
const LOCKED_DAY: ActionResult = { ok: false, message: "Este dia não pode mais ser alterado" };

/** O dia é o do momento do toque, calculado aqui no servidor, no fuso de São Paulo. */
export async function addWaterToday(amount: string): Promise<ActionResult> {
  await requireSession();
  const amountMl = parseAmountMl(String(amount));
  if (amountMl === null) return BAD_AMOUNT;
  const database = db();
  if (!(await firstDay(database))) redirect("/peso");
  await addEntry(database, dayInSaoPaulo(new Date()), amountMl);
  refresh();
  return { ok: true };
}

/** A tela de ontem manda a data que mostra: aberta desde a véspera, ela não grava no dia errado. */
export async function addWaterOn(day: string, amount: string): Promise<ActionResult> {
  await requireSession();
  const amountMl = parseAmountMl(String(amount));
  if (amountMl === null) return BAD_AMOUNT;
  const database = db();
  const first = await firstDay(database);
  if (!first) redirect("/peso");
  const editable = isEditableDay(String(day), dayInSaoPaulo(new Date()), first);
  if (editable) await addEntry(database, String(day), amountMl);
  // Também na recusa: a tela passa a mostrar o ontem de agora.
  refresh();
  return editable ? { ok: true } : LOCKED_DAY;
}

export async function deleteWater(id: string): Promise<ActionResult> {
  await requireSession();
  const deleted = await deleteEntry(db(), String(id), dayInSaoPaulo(new Date()));
  refresh();
  return deleted ? { ok: true } : LOCKED_DAY;
}

export async function saveWeight(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  await requireSession();
  const weightTenths = parseWeightTenths(String(form.get("weight") ?? ""));
  if (weightTenths === null) {
    return { ok: false, message: "O peso vai de 30 a 300 kg, com até uma casa decimal" };
  }
  const mlPerKg = parseMlPerKg(String(form.get("mlPerKg") ?? ""));
  if (mlPerKg === null) {
    return { ok: false, message: "Os ml por kg vão de 20 a 60, em número inteiro" };
  }
  await saveGoal(db(), dayInSaoPaulo(new Date()), { weightTenths, mlPerKg });
  redirect("/");
}
