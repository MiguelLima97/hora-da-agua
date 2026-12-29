"use client";

import { unstable_rethrow } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import type { Day } from "@/lib/types";
import { addWaterOn, addWaterToday } from "../actions";

const BUTTON = "h-14 rounded-xl bg-sky-700 text-lg font-semibold text-white disabled:opacity-60";

/** Sem `day`, registra hoje (o servidor resolve a data); com `day`, naquele dia. */
export function AddWater({ day }: { day?: Day }) {
  const [other, setOther] = useState("");
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function add(amount: string, onAdded?: () => void) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await (day ? addWaterOn(day, amount) : addWaterToday(amount));
        if (result.ok) onAdded?.();
        else setMessage(result.message);
      } catch (error) {
        // O redirecionamento para /entrar ou /peso passa por aqui e não é falha.
        unstable_rethrow(error);
        setMessage("Não registrado. Tente de novo");
      }
    });
  }

  function addOther(event: FormEvent) {
    event.preventDefault();
    add(other, () => setOther(""));
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <button type="button" disabled={pending} onClick={() => add("700")} className={BUTTON}>
          700 ml
        </button>
        <button type="button" disabled={pending} onClick={() => add("200")} className={BUTTON}>
          200 ml
        </button>
      </div>
      <form onSubmit={addOther} className="flex gap-3">
        <input
          value={other}
          onChange={(event) => setOther(event.target.value)}
          inputMode="numeric"
          aria-label="Outro valor em ml"
          placeholder="Outro valor (ml)"
          className="h-12 min-w-0 flex-1 rounded-xl border border-foreground/20 bg-transparent px-4 text-lg"
        />
        <button type="submit" disabled={pending} className={`${BUTTON} !h-12 px-5`}>
          Adicionar
        </button>
      </form>
      {message && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {message}
        </p>
      )}
    </section>
  );
}
