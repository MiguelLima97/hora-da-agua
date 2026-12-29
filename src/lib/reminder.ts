import { deleteSubscription, listSubscriptions, type Subscription } from "@/lib/push-store";
import { missingToPaceMl, slotAt } from "@/lib/reminder-rules";
import { dayInSaoPaulo } from "@/lib/time";
import type { Db } from "@/lib/types";
import { dayView } from "@/lib/water-store";

/** Envia o texto a um aparelho; na falha, o erro traz o `statusCode` do serviço de push. */
export type Send = (subscription: Subscription, body: string) => Promise<void>;

export type ReminderResult =
  | "outside_window"
  | "no_goal"
  | "on_pace"
  | "no_device"
  | "already_sent"
  | "sent"
  | "failed";

const EXPIRED = [404, 410];

export async function runReminder(db: Db, send: Send, now: Date): Promise<ReminderResult> {
  const slot = slotAt(now);
  if (slot === null) return "outside_window";

  const day = dayInSaoPaulo(now);
  const view = await dayView(db, day);
  if (!view) return "no_goal";

  const missing = missingToPaceMl(view.totalMl, view.goalMl, slot);
  if (missing === 0) return "on_pace";

  const subscriptions = await listSubscriptions(db);
  if (subscriptions.length === 0) return "no_device";

  // A trava vem antes do envio: a chave (day, slot) deixa só uma chamada passar.
  const lock = await db.query(
    "insert into reminder_sent (day, slot) values ($1, $2) on conflict do nothing returning slot",
    [day, slot],
  );
  if (lock.rows.length === 0) return "already_sent";

  const body = `${missing === 1 ? "Falta" : "Faltam"} ${missing.toLocaleString("pt-BR")} ml para o ritmo das ${slot}h.`;
  const delivered = await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await send(subscription, body);
        return true;
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // Só o código: a mensagem e o erro podem trazer o endereço da inscrição.
        console.error("Lembrete não entregue a um aparelho:", status ?? "sem resposta");
        if (status && EXPIRED.includes(status)) await deleteSubscription(db, subscription.endpoint);
        return false;
      }
    }),
  );

  if (delivered.includes(true)) return "sent";
  // Ninguém recebeu: destrava para o próximo disparo tentar de novo.
  await db.query("delete from reminder_sent where day = $1 and slot = $2", [day, slot]);
  return "failed";
}
