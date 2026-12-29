"use server";

import { redirect } from "next/navigation";
import { tryAccessCode } from "@/lib/access";
import { db } from "@/lib/db";
import { startSession } from "@/lib/session";
import type { ActionResult } from "@/lib/types";

export async function enter(_previous: ActionResult, form: FormData): Promise<ActionResult> {
  const code = form.get("code");
  const result = await tryAccessCode(db(), typeof code === "string" ? code : "", new Date());
  if (result === "wrong") return { ok: false, message: "Código incorreto" };
  if (result === "locked") {
    return { ok: false, message: "Muitas tentativas. Tente em 15 minutos" };
  }
  await startSession();
  redirect("/");
}
