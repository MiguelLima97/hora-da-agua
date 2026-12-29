import { WebPushError } from "web-push";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest";
import { testDb } from "@/test/db";
import { saveGoal } from "@/lib/goal-store";
import { listSubscriptions, saveSubscription } from "@/lib/push-store";
import { runReminder, type Send } from "@/lib/reminder";

const NOW = new Date("2026-12-29T11:20:00-03:00");
const phone = { endpoint: "https://push.example/phone", p256dh: "chave", auth: "segredo" };
const tablet = { ...phone, endpoint: "https://push.example/tablet" };

let db: Awaited<ReturnType<typeof testDb>>;
let sent: { endpoint: string; body: string }[];

// O único dublê é o serviço de push; a falha é o erro real do web-push.
const failure = (status: number) =>
  new WebPushError("falhou", status, {}, "", "https://push.example");
const send: Send = async (subscription, body) => {
  sent.push({ endpoint: subscription.endpoint, body });
};

beforeAll(async () => {
  db = await testDb();
});
afterAll(async () => {
  await db.close();
});
beforeEach(async () => {
  sent = [];
  await db.query("delete from goal_setting");
  await db.query("delete from push_subscription");
  await db.query("delete from reminder_sent");
  await db.query("delete from water_entry");
});

async function atrasado() {
  await saveGoal(db, "2026-12-29", { weightTenths: 725, mlPerKg: 35 });
  await saveSubscription(db, phone);
}

describe("lembrete: só para quem está atrasado, um envio por horário", () => {
  test("fora da janela não envia", async () => {
    await atrasado();
    expect(await runReminder(db, send, new Date("2026-12-29T12:00:00-03:00"))).toBe("outside_window");
    expect(sent).toEqual([]);
  });

  test("sem peso não envia", async () => {
    await saveSubscription(db, phone);
    expect(await runReminder(db, send, NOW)).toBe("no_goal");
    expect(sent).toEqual([]);
  });

  test("atrasado recebe quanto falta", async () => {
    await atrasado();
    expect(await runReminder(db, send, NOW)).toBe("sent");
    expect(sent).toEqual([{ endpoint: phone.endpoint, body: "Faltam 508 ml para o ritmo das 11h." }]);
  });

  test("no ritmo não envia", async () => {
    await atrasado();
    await db.query("insert into water_entry (day, amount_ml) values ('2026-12-29', 508)");
    expect(await runReminder(db, send, NOW)).toBe("on_pace");
    expect(sent).toEqual([]);
  });

  test("sem aparelho não trava o horário", async () => {
    await saveGoal(db, "2026-12-29", { weightTenths: 725, mlPerKg: 35 });
    expect(await runReminder(db, send, NOW)).toBe("no_device");
    await saveSubscription(db, phone);
    expect(await runReminder(db, send, NOW)).toBe("sent");
  });

  test("duas chamadas simultâneas: um envio", async () => {
    await atrasado();
    const results = await Promise.all([runReminder(db, send, NOW), runReminder(db, send, NOW)]);
    expect(results.sort()).toEqual(["already_sent", "sent"]);
    expect(sent).toHaveLength(1);
  });

  test("falha e nova tentativa", async () => {
    await atrasado();
    const down: Send = async () => {
      throw failure(500);
    };
    expect(await runReminder(db, down, NOW)).toBe("failed");
    expect(await runReminder(db, send, NOW)).toBe("sent");
    expect(sent).toHaveLength(1);
  });

  test.each([404, 410])("inscrição vencida (%i) é apagada, só ela", async (status) => {
    await atrasado();
    await saveSubscription(db, tablet);
    const expired: Send = async (subscription) => {
      if (subscription.endpoint === tablet.endpoint) throw failure(status);
    };
    expect(await runReminder(db, expired, NOW)).toBe("sent");
    expect((await listSubscriptions(db)).map((s) => s.endpoint)).toEqual([phone.endpoint]);
  });

  test("outra falha não apaga a inscrição", async () => {
    await atrasado();
    await runReminder(db, async () => Promise.reject(failure(500)), NOW);
    expect(await listSubscriptions(db)).toHaveLength(1);
  });
});
