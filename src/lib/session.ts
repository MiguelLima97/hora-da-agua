import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";

const COOKIE = "session";
const MAX_AGE_S = 400 * 24 * 60 * 60; // o máximo que os navegadores aceitam

/** Muda junto com o código: trocar o código desconecta todos os aparelhos. */
export function sessionToken(code: string = env("ACCESS_CODE")): string {
  return createHmac("sha256", env("SESSION_SECRET")).update(code).digest("base64url");
}

export function isValidSession(value: string | undefined): boolean {
  const given = Buffer.from(value ?? "");
  const expected = Buffer.from(sessionToken());
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Para páginas: só lê o cookie. */
export async function hasSession(): Promise<boolean> {
  const store = await cookies();
  return isValidSession(store.get(COOKIE)?.value);
}

/** Grava o cookie. Só funciona em Server Action ou Route Handler. */
export async function startSession(): Promise<void> {
  const store = await cookies();
  store.set(COOKIE, sessionToken(), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

/** Para Server Actions: sem acesso vai para a tela do código; com acesso renova o cookie. */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect("/entrar");
  await startSession();
}
