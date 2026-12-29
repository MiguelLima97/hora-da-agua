import { goalFor } from "@/lib/goal-store";
import { dayInSaoPaulo } from "@/lib/time";
import type { Day, DayView, Db } from "@/lib/types";
import { goalMl } from "@/lib/water-rules";

const TIME = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  hour: "2-digit",
  minute: "2-digit",
});

export async function addEntry(db: Db, day: Day, amountMl: number): Promise<void> {
  await db.query("insert into water_entry (day, amount_ml) values ($1, $2)", [day, amountMl]);
}

/**
 * Apaga num só comando que confere o dia: só hoje ou ontem podem mudar. Devolve false só quando o
 * registro existe e não pode mais mudar; o que já tinha sido apagado não é recusa.
 */
export async function deleteEntry(db: Db, id: string, today: Day): Promise<boolean> {
  const deleted = await db.query(
    "delete from water_entry where id = $1 and day in ($2::date, $2::date - 1) returning id",
    [id, today],
  );
  if (deleted.rows.length > 0) return true;
  return (await db.query("select 1 from water_entry where id = $1", [id])).rows.length === 0;
}

/**
 * Total, meta e registros de um dia; null sem peso. Do mais novo ao mais antigo, e por último o que
 * foi incluído depois do dia: esse não tem a hora em que a água foi bebida.
 */
export async function dayView(db: Db, day: Day): Promise<DayView | null> {
  const goal = await goalFor(db, day);
  if (!goal) return null;
  const { rows } = await db.query<{ id: string; amount_ml: number; created_at: Date }>(
    "select id, amount_ml, created_at from water_entry where day = $1 order by created_at desc",
    [day],
  );
  return {
    day,
    totalMl: rows.reduce((total, row) => total + row.amount_ml, 0),
    goalMl: goalMl(goal.weightTenths, goal.mlPerKg),
    entries: rows
      .map((row) => ({
        id: row.id,
        amountMl: row.amount_ml,
        time: dayInSaoPaulo(row.created_at) > day ? null : TIME.format(row.created_at),
      }))
      .sort((a, b) => Number(a.time === null) - Number(b.time === null)),
  };
}
