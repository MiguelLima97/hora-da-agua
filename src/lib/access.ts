import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import type { Db } from "@/lib/types";

const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;

export type AccessResult = "ok" | "wrong" | "locked";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** A tentativa é contada antes da comparação, para que pedidos simultâneos não passem do limite. */
export async function tryAccessCode(db: Db, code: string, now: Date): Promise<AccessResult> {
  const { rows } = await db.query(
    `update access_attempt set
       failed = case when failed + 1 >= $3 then 0 else failed + 1 end,
       locked_until = case when failed + 1 >= $3 then $2::timestamptz end
     where id = 1 and (locked_until is null or locked_until <= $1::timestamptz)
     returning id`,
    [now.toISOString(), new Date(now.getTime() + LOCK_MS).toISOString(), MAX_FAILURES],
  );
  if (rows.length === 0) return "locked";
  if (!timingSafeEqual(digest(code), digest(env("ACCESS_CODE")))) return "wrong";
  await db.query("update access_attempt set failed = 0, locked_until = null where id = 1");
  return "ok";
}
