"use client";

import { useActionState } from "react";
import { enter } from "./actions";

export function AccessForm() {
  const [state, action, pending] = useActionState(enter, { ok: true });

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-2">
        <span>Código de acesso</span>
        <input
          name="code"
          type="password"
          autoComplete="current-password"
          required
          className="h-12 rounded-xl border border-foreground/20 bg-transparent px-4 text-lg"
        />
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
        Entrar
      </button>
    </form>
  );
}
