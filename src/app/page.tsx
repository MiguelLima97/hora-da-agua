import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { firstDay } from "@/lib/goal-store";
import { hasSession } from "@/lib/session";
import { addDays, dayInSaoPaulo } from "@/lib/time";
import { isEditableDay } from "@/lib/water-rules";
import { dayView } from "@/lib/water-store";
import { AddWater } from "./_components/add-water";
import { EntryList } from "./_components/entry-list";
import { GoTo } from "./_components/go-to";
import { KeepFresh } from "./_components/keep-fresh";
import { ReminderStatus } from "./_components/reminder-status";

const ml = (value: number) => `${value.toLocaleString("pt-BR")} ml`;

// Tudo o que é do usuário fica depois da conferência, fora da parte estática.
async function Today() {
  if (!(await hasSession())) redirect("/entrar");
  // A hora é a do pedido: sem isto, a pré-renderização (que já tem o cookie) chega a lê-la.
  await io();
  const today = dayInSaoPaulo(new Date());
  const view = await dayView(db(), today);
  if (!view) return <GoTo href="/peso" />;
  const canFixYesterday = isEditableDay(addDays(today, -1), today, await firstDay(db()));

  return (
    <>
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold">Hoje</h1>
        <nav className="flex gap-6 text-sky-700 dark:text-sky-400">
          {canFixYesterday && (
            <Link href="/ontem" className="py-2">
              Ontem
            </Link>
          )}
          <Link href="/historico" className="py-2">
            Histórico
          </Link>
          <Link href="/peso" className="py-2">
            Peso
          </Link>
        </nav>
      </header>
      <section className="flex flex-col gap-1">
        <p className="text-5xl font-semibold">{ml(view.totalMl)}</p>
        <p>Meta: {ml(view.goalMl)}</p>
        <p className="text-lg font-semibold">
          {view.totalMl >= view.goalMl ? "Meta batida" : `Faltam ${ml(view.goalMl - view.totalMl)}`}
        </p>
      </section>
      <AddWater />
      <ReminderStatus publicKey={env("VAPID_PUBLIC_KEY")} />
      <EntryList label="Registros de hoje" entries={view.entries} />
      <KeepFresh day={view.day} />
    </>
  );
}

export default function Home() {
  return (
    <main className="flex flex-col gap-6">
      <Suspense>
        <Today />
      </Suspense>
    </main>
  );
}
