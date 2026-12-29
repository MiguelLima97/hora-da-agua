import type { Day, Db } from "@/lib/types";
import { goalMl } from "@/lib/water-rules";

export type HistoryDay = { day: Day; totalMl: number; goalMl: number; met: boolean };

/**
 * Os 30 dias anteriores a hoje, de ontem para trás. A meta de cada dia é a linha mais recente
 * até ele, a que valia na época; dia sem nenhuma é anterior ao primeiro dia de uso e não aparece.
 */
export async function history(db: Db, today: Day): Promise<HistoryDay[]> {
  const { rows } = await db.query<{
    day: Day;
    total_ml: number;
    weight_tenths: number;
    ml_per_kg: number;
  }>(
    `select d.day, g.weight_tenths, g.ml_per_kg,
            (select coalesce(sum(amount_ml), 0)::int from water_entry w where w.day = d.day) as total_ml
     from (select $1::date - n as day from generate_series(1, 30) as n) as d
     cross join lateral (
       select weight_tenths, ml_per_kg from goal_setting
       where effective_on <= d.day order by effective_on desc limit 1
     ) as g
     order by d.day desc`,
    [today],
  );
  return rows.map((row) => {
    const goal = goalMl(row.weight_tenths, row.ml_per_kg);
    return { day: row.day, totalMl: row.total_ml, goalMl: goal, met: row.total_ml >= goal };
  });
}
