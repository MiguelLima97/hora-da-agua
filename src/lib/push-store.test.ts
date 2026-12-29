import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { listSubscriptions, parseSubscription, saveSubscription } from "@/lib/push-store";

let db: Awaited<ReturnType<typeof testDb>>;

beforeAll(async () => {
  db = await testDb();
});
afterAll(async () => {
  await db.close();
});

const keys = { p256dh: "chave", auth: "segredo" };
const endpoint = "https://push.example/phone";

describe("inscrição do celular", () => {
  test("aceita o formato de PushSubscription.toJSON()", () => {
    expect(parseSubscription({ endpoint, expirationTime: null, keys })).toEqual({ endpoint, ...keys });
  });

  test.each([
    null,
    "texto",
    { keys },
    { endpoint: "http://push.example/phone", keys },
    { endpoint: "nada", keys },
    { endpoint },
    { endpoint, keys: { p256dh: "chave" } },
    { endpoint, keys: { p256dh: "", auth: "segredo" } },
  ])("recusa %j", (input) => {
    expect(parseSubscription(input)).toBeNull();
  });

  test("reenviar a mesma inscrição atualiza as chaves sem duplicar", async () => {
    await saveSubscription(db, { endpoint, ...keys });
    await saveSubscription(db, { endpoint, p256dh: "nova", auth: "outro" });
    expect(await listSubscriptions(db)).toEqual([{ endpoint, p256dh: "nova", auth: "outro" }]);
  });
});
