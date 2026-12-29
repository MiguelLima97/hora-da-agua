import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { hasSession } from "@/lib/session";
import { addDays, dayInSaoPaulo } from "@/lib/time";
import { dayView } from "@/lib/water-store";
import { AddWater } from "../_components/add-water";
import { EntryList } from "../_components/entry-list";
import { GoTo } from "../_components/go-to";
import { KeepFresh } from "../_components/keep-fresh";

const ml = (value: number) => `${value.toLocaleString("pt-BR")} ml`;

async function Yesterday() {
  if (!(await hasSession())) redirect("/entrar");
  await io(); // como em `/`: a hora só é lida no pedido
  const today = dayInSaoPaulo(new Date());
  // Sem meta até ontem, é o primeiro dia de uso (ou ainda não há peso): nada a corrigir.
  const view = await dayView(db(), addDays(today, -1));
  if (!view) return <GoTo href="/" />;

  return (
    <>
      <section className="flex flex-col gap-1">
        <p className="text-5xl font-semibold">{ml(view.totalMl)}</p>
        <p>Meta: {ml(view.goalMl)}</p>
      </section>
      <AddWater day={view.day} />
      <EntryList label="Registros de ontem" entries={view.entries} />
      <KeepFresh day={today} />
    </>
  );
}

export default function YesterdayPage() {
  return (
    <main className="flex flex-col gap-6">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold">Ontem</h1>
        <Link href="/" className="py-2 text-sky-700 dark:text-sky-400">
          Voltar
        </Link>
      </header>
      <Suspense>
        <Yesterday />
      </Suspense>
    </main>
  );
}
