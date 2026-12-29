import type { Day, Db } from "@/lib/types";

export type Goal = { weightTenths: number; mlPerKg: number };

/** Só grava a linha de hoje: os dias anteriores guardam a sua meta. */
export async function saveGoal(db: Db, today: Day, goal: Goal): Promise<void> {
  await db.query(
    `insert into goal_setting (effective_on, weight_tenths, ml_per_kg) values ($1, $2, $3)
     on conflict (effective_on) do update
       set weight_tenths = excluded.weight_tenths, ml_per_kg = excluded.ml_per_kg`,
    [today, goal.weightTenths, goal.mlPerKg],
  );
}

/** A linha mais recente até o dia pedido; null antes do primeiro peso. */
export async function goalFor(db: Db, day: Day): Promise<Goal | null> {
  const { rows } = await db.query<{ weight_tenths: number; ml_per_kg: number }>(
    `select weight_tenths, ml_per_kg from goal_setting
     where effective_on <= $1 order by effective_on desc limit 1`,
    [day],
  );
  return rows[0] ? { weightTenths: rows[0].weight_tenths, mlPerKg: rows[0].ml_per_kg } : null;
}

export async function firstDay(db: Db): Promise<Day | null> {
  const { rows } = await db.query<{ day: Day | null }>(
    "select min(effective_on) as day from goal_setting",
  );
  return rows[0]?.day ?? null;
}
