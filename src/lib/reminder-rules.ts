/** O ritmo esperado (20% da meta às 11h, 50% às 15h, 80% às 19h) e a janela de cada lembrete. */
import { hourInSaoPaulo } from "@/lib/time";
import type { Slot } from "@/lib/types";

const PERCENT: Record<Slot, number> = { 11: 20, 15: 50, 19: 80 };

/** O horário só vale durante a própria hora de São Paulo. */
export function slotAt(now: Date): Slot | null {
  const hour = hourInSaoPaulo(now);
  return hour in PERCENT ? (hour as Slot) : null;
}

export function missingToPaceMl(totalMl: number, goalMl: number, slot: Slot): number {
  return Math.max(0, Math.ceil((goalMl * PERCENT[slot]) / 100) - totalMl);
}

/** São Paulo está a horas inteiras do UTC: os minutos são os mesmos. */
export function secondsToEndOfHour(now: Date): number {
  return 3600 - (now.getUTCMinutes() * 60 + now.getUTCSeconds());
}

export type ReminderState = "can_enable" | "active" | "off";

/**
 * Separa quem nunca ativou de quem ativou e depois desligou. Desligar nos Ajustes do iPhone não
 * vira `denied`, então a prova de que ativou é a inscrição que ficou ou a marca no aparelho.
 */
export function reminderState(device: {
  permission: "default" | "granted" | "denied";
  subscribed: boolean;
  activatedBefore: boolean;
}): ReminderState {
  const { permission, subscribed, activatedBefore } = device;
  if (permission === "granted" && subscribed) return "active";
  return permission === "denied" || subscribed || activatedBefore ? "off" : "can_enable";
}
