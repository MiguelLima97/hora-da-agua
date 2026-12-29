import type { Day } from "@/lib/types";

const SAO_PAULO = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

function partsInSaoPaulo(now: Date) {
  const parts = SAO_PAULO.formatToParts(now);
  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function dayInSaoPaulo(now: Date): Day {
  const { year, month, day } = partsInSaoPaulo(now);
  return `${year}-${month}-${day}`;
}

export function hourInSaoPaulo(now: Date): number {
  return Number(partsInSaoPaulo(now).hour);
}

/** Conta dias de calendário: a conta é feita em UTC, sem fuso nem horário de verão. */
export function addDays(day: Day, n: number): Day {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
