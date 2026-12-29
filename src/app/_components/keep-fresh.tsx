"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dayInSaoPaulo } from "@/lib/time";
import type { Day } from "@/lib/types";

/** Atualiza a tela quando o app volta ao primeiro plano e na virada do dia de São Paulo. */
export function KeepFresh({ day }: { day: Day }) {
  const router = useRouter();

  useEffect(() => {
    // Sem rede, atualizar trocaria a tela pela página de erro do navegador.
    const refresh = () => {
      if (document.visibilityState === "visible" && navigator.onLine) router.refresh();
    };
    const timer = setInterval(() => {
      if (dayInSaoPaulo(new Date()) !== day) refresh();
    }, 5_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [day, router]);

  return null;
}
