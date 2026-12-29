import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { goalFor } from "@/lib/goal-store";
import { hasSession } from "@/lib/session";
import { dayInSaoPaulo } from "@/lib/time";
import { goalMl } from "@/lib/water-rules";
import { WeightForm } from "./form";

async function Weight() {
  if (!(await hasSession())) redirect("/entrar");
  await io(); // como em `/`: a hora só é lida no pedido
  const goal = await goalFor(db(), dayInSaoPaulo(new Date()));

  return (
    <>
      {goal ? (
        <div className="flex items-baseline justify-between gap-4">
          <p>Meta atual: {goalMl(goal.weightTenths, goal.mlPerKg).toLocaleString("pt-BR")} ml</p>
          <Link href="/" className="py-2 text-sky-700 dark:text-sky-400">
            Voltar
          </Link>
        </div>
      ) : (
        <p>Informe seu peso para calcular a meta do dia.</p>
      )}
      <WeightForm
        weight={goal ? (goal.weightTenths / 10).toLocaleString("pt-BR") : ""}
        mlPerKg={goal?.mlPerKg ?? 35}
      />
    </>
  );
}

export default function WeightPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="text-3xl font-semibold">Seu peso</h1>
      <Suspense>
        <Weight />
      </Suspense>
    </main>
  );
}
