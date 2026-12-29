"use server";

import { db } from "@/lib/db";
import { parseSubscription, saveSubscription as store } from "@/lib/push-store";
import { requireSession } from "@/lib/session";
import type { ActionResult } from "@/lib/types";

export async function saveSubscription(input: unknown): Promise<ActionResult> {
  await requireSession();
  const subscription = parseSubscription(input);
  if (!subscription) return { ok: false, message: "Inscrição inválida" };
  await store(db(), subscription);
  return { ok: true };
}
