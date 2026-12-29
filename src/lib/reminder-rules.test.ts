import { describe, expect, test } from "vitest";
import {
  missingToPaceMl,
  reminderState,
  secondsToEndOfHour,
  slotAt,
} from "@/lib/reminder-rules";

describe("mínimo por horário: 20%, 50% e 80% da meta", () => {
  test.each([
    [11, 508],
    [15, 1269],
    [19, 2031],
  ] as const)("meta de 2538 às %ih: mínimo de %i ml", (slot, minimum) => {
    expect(missingToPaceMl(minimum, 2538, slot)).toBe(0);
    expect(missingToPaceMl(minimum - 1, 2538, slot)).toBe(1);
  });

  test("acima do mínimo não falta nada", () => {
    expect(missingToPaceMl(2538, 2538, 11)).toBe(0);
  });
});

describe("janela do lembrete: só durante a hora marcada", () => {
  // Horários de São Paulo, UTC-3.
  const at = (time: string) => new Date(`2026-12-29T${time}-03:00`);

  test("a janela vai de 11:00 a 11:59", () => {
    expect(slotAt(at("10:59:59"))).toBeNull();
    expect(slotAt(at("11:00:00"))).toBe(11);
    expect(slotAt(at("11:59:59"))).toBe(11);
    expect(slotAt(at("12:00:00"))).toBeNull();
  });

  test("15h e 19h também têm janela", () => {
    expect(slotAt(at("15:30:00"))).toBe(15);
    expect(slotAt(at("19:30:00"))).toBe(19);
  });

  test("a validade vai até o fim da hora", () => {
    expect(secondsToEndOfHour(at("11:20:00"))).toBe(2400);
  });
});

describe("estado dos lembretes no aparelho", () => {
  const never = { permission: "default", subscribed: false, activatedBefore: false } as const;

  test("quem nunca ativou vê o botão", () => {
    expect(reminderState(never)).toBe("can_enable");
  });

  test("ativos: permissão dada e inscrição", () => {
    expect(reminderState({ permission: "granted", subscribed: true, activatedBefore: true })).toBe(
      "active",
    );
  });

  // O que o iOS informa com as notificações desligadas em Ajustes não é documentado.
  test.each([
    { permission: "default", subscribed: true, activatedBefore: true },
    { permission: "default", subscribed: false, activatedBefore: true },
    { permission: "granted", subscribed: false, activatedBefore: true },
    { permission: "default", subscribed: true, activatedBefore: false },
    { permission: "denied", subscribed: true, activatedBefore: true },
  ] as const)("desligados depois de ativar: %o", (device) => {
    expect(reminderState(device)).toBe("off");
  });

  test("permissão recusada no primeiro pedido também é desligado", () => {
    expect(reminderState({ ...never, permission: "denied" })).toBe("off");
  });
});
