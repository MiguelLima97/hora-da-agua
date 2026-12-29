"use client";

import { useActionState } from "react";
import { saveWeight } from "../actions";

const INPUT = "h-12 rounded-xl border border-foreground/20 bg-transparent px-4 text-lg";

export function WeightForm({ weight, mlPerKg }: { weight: string; mlPerKg: number }) {
  const [state, action, pending] = useActionState(saveWeight, { ok: true });

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span>Peso (kg)</span>
        {/* A chave recria o campo quando o valor salvo muda: a tela pode ficar guardada. */}
        <input key={weight} name="weight" defaultValue={weight} inputMode="decimal" className={INPUT} />
      </label>
      <label className="flex flex-col gap-2">
        <span>ml por kg</span>
        <input key={mlPerKg} name="mlPerKg" defaultValue={mlPerKg} inputMode="numeric" className={INPUT} />
      </label>
      {!state.ok && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-xl bg-sky-700 text-lg font-semibold text-white disabled:opacity-60"
      >
        Salvar
      </button>
    </form>
  );
}
