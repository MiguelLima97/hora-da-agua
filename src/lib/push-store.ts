import type { Db } from "@/lib/types";

export type Subscription = { endpoint: string; p256dh: string; auth: string };

const filled = (value: unknown): value is string => typeof value === "string" && value !== "";

/** Confere o que o navegador manda: endereço `https:` e as duas chaves. */
export function parseSubscription(input: unknown): Subscription | null {
  const { endpoint, keys } = (input ?? {}) as { endpoint?: unknown; keys?: Record<string, unknown> };
  if (!filled(endpoint) || URL.parse(endpoint)?.protocol !== "https:") return null;
  const p256dh = keys?.p256dh;
  const auth = keys?.auth;
  return filled(p256dh) && filled(auth) ? { endpoint, p256dh, auth } : null;
}

export async function saveSubscription(db: Db, { endpoint, p256dh, auth }: Subscription): Promise<void> {
  await db.query(
    `insert into push_subscription (endpoint, p256dh, auth) values ($1, $2, $3)
     on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth`,
    [endpoint, p256dh, auth],
  );
}

export async function listSubscriptions(db: Db): Promise<Subscription[]> {
  const { rows } = await db.query<Subscription>("select endpoint, p256dh, auth from push_subscription");
  return rows;
}

export async function deleteSubscription(db: Db, endpoint: string): Promise<void> {
  await db.query("delete from push_subscription where endpoint = $1", [endpoint]);
}
