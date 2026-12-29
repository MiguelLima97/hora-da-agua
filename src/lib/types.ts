/** 'AAAA-MM-DD', sempre em São Paulo. */
export type Day = string;

export type Slot = 11 | 15 | 19;

/** O `Pool` do pg em produção, o PGlite nos testes. */
export type Db = {
  query<Row = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: Row[] }>;
};

export type ActionResult = { ok: true } | { ok: false; message: string };

export type DayView = {
  day: Day;
  totalMl: number;
  goalMl: number;
  /** `time` é null no registro incluído depois do dia. */
  entries: { id: string; amountMl: number; time: string | null }[];
};
