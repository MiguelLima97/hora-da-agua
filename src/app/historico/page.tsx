import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/db";
import { firstDay } from "@/lib/goal-store";
import { history } from "@/lib/history-store";
import { hasSession } from "@/lib/session";
import { dayInSaoPaulo } from "@/lib/time";
import type { Day } from "@/lib/types";
import { GoTo } from "../_components/go-to";
import { KeepFresh } from "../_components/keep-fresh";

const ml = (value: number) => `${value.toLocaleString("pt-BR")} ml`;

// O dia já é o de São Paulo: formatar em UTC não o desloca.
const DATE = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "UTC",
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
});
const label = (day: Day) => DATE.format(new Date(`${day}T00:00:00Z`));

async function History() {
  if (!(await hasSession())) redirect("/entrar");
  await io(); // como em `/`: a hora só é lida no pedido
  const today = dayInSaoPaulo(new Date());
  if (!(await firstDay(db()))) return <GoTo href="/peso" />;
  const days = await history(db(), today);

  return (
    <>
      {days.length === 0 ? (
        <p>O histórico começa amanhã</p>
      ) : (
        <ul aria-label="Dias anteriores" className="divide-y divide-foreground/10">
          {days.map((day) => (
            <li key={day.day} className="flex flex-col gap-1 py-3">
              <div className="flex justify-between gap-4">
                <span>{label(day.day)}</span>
                <span className="font-semibold">{ml(day.totalMl)}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span>Meta: {ml(day.goalMl)}</span>
                <span className={day.met ? "font-semibold text-sky-700 dark:text-sky-400" : ""}>
                  {day.met ? "Meta batida" : "Meta não batida"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <KeepFresh day={today} />
    </>
  );
}

export default function HistoryPage() {
  return (
    <main className="flex flex-col gap-6">
      <header className="flex items-baseline justify-between gap-4">
        <h1 className="text-3xl font-semibold">Histórico</h1>
        <Link href="/" className="py-2 text-sky-700 dark:text-sky-400">
          Voltar
        </Link>
      </header>
      <Suspense>
        <History />
      </Suspense>
    </main>
  );
}
