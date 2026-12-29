"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { DayView } from "@/lib/types";
import { deleteWater } from "../actions";

/** Os registros de um dia, cada um com Apagar. */
export function EntryList({ label, entries }: { label: string; entries: DayView["entries"] }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function remove(id: string) {
    setMessage("");
    startTransition(async () => {
      try {
        const result = await deleteWater(id);
        if (!result.ok) setMessage(result.message);
      } catch (error) {
        unstable_rethrow(error);
        setMessage("Não apagado. Tente de novo");
      }
    });
  }

  return (
    <>
      {message && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {message}
        </p>
      )}
      {entries.length > 0 && (
        <ul aria-label={label} className="divide-y divide-foreground/10">
          {entries.map((entry) => (
            <li key={entry.id} className="flex items-center gap-4 py-1">
              <span>{entry.time ?? "Incluído depois"}</span>
              <span className="ml-auto">{entry.amountMl.toLocaleString("pt-BR")} ml</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(entry.id)}
                className="min-h-11 px-2 text-red-600 disabled:opacity-60 dark:text-red-400"
              >
                Apagar
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
