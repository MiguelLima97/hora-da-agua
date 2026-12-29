"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Leva a outra rota a partir do cliente. Não usa `redirect()` na página: o Next guarda a tela
 * escondida com o redirecionamento pendente e o repete quando ela volta, já com o estado mudado.
 */
export function GoTo({ href }: { href: "/" | "/peso" }) {
  const router = useRouter();
  useEffect(() => router.replace(href), [router, href]);
  return null;
}
