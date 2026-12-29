"use client";

import { unstable_rethrow } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { type ReminderState, reminderState } from "@/lib/reminder-rules";
import { saveSubscription } from "../reminder-actions";

type State = ReminderState | "checking" | "not_installed" | "unsupported";

/** Marca neste aparelho de que os lembretes já estiveram ativos. */
const ACTIVATED = "lembretes-ativados";

const isInstalled = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const register = () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });

/** A chave VAPID vem em base64url; o navegador pede os bytes. */
function keyBytes(base64url: string) {
  const binary = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function readState(): Promise<State> {
  if (!isInstalled()) return "not_installed";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    return "unsupported";
  }
  const subscription = await (await register()).pushManager.getSubscription();
  const state = reminderState({
    permission: Notification.permission,
    subscribed: subscription !== null,
    activatedBefore: localStorage.getItem(ACTIVATED) !== null,
  });
  if (state === "active" && subscription) {
    localStorage.setItem(ACTIVATED, "1");
    // Reenvia a cada abertura: o servidor pode ter apagado a inscrição.
    saveSubscription(subscription.toJSON()).catch(unstable_rethrow);
  }
  return state;
}

export function ReminderStatus({ publicKey }: { publicKey: string }) {
  const [state, setState] = useState<State>("checking");
  const [message, setMessage] = useState("");

  const check = useCallback(() => {
    // Se o registro do service worker falhar, oferece ativar de novo.
    readState()
      .then((next) => {
        setState(next);
        if (next === "active") setMessage("");
      })
      .catch(() => setState("can_enable"));
  }, []);

  useEffect(() => {
    check();
    // A permissão muda nos Ajustes, com o app em segundo plano.
    const onVisible = () => {
      if (document.visibilityState === "visible") check();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [check]);

  async function enable() {
    setMessage("");
    try {
      // O iPhone só aceita o pedido de permissão dentro do toque.
      if ((await Notification.requestPermission()) !== "granted") {
        // Desligado em Ajustes, o pedido volta sem abrir nada: o toque precisa dizer isso.
        setState("off");
        setMessage("As notificações continuam desligadas. Ligue em Ajustes");
        return;
      }
      await register();
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      });
      const result = await saveSubscription(subscription.toJSON());
      if (result.ok) {
        localStorage.setItem(ACTIVATED, "1");
        setState("active");
      }
      else setMessage(result.message);
    } catch (error) {
      unstable_rethrow(error);
      setMessage("Não foi possível ativar. Tente de novo");
    }
  }

  if (state === "checking") return null;

  return (
    <section aria-label="Lembretes" className="flex flex-col gap-2 border-t border-foreground/10 pt-4">
      {state === "not_installed" && (
        <p>Para receber lembretes, toque em Compartilhar, depois em Adicionar à Tela de Início e abra pelo ícone.</p>
      )}
      {state === "unsupported" && <p>Lembretes pedem o iOS 16.4 ou mais novo.</p>}
      {state === "off" && (
        <>
          <p className="font-semibold text-amber-700 dark:text-amber-400">Lembretes desligados</p>
          <p>Para religar: abra Ajustes, toque em Notificações, depois em Água, e ligue Permitir Notificações.</p>
        </>
      )}
      {/* Com `denied` o navegador não pergunta de novo: só os Ajustes resolvem. */}
      {(state === "can_enable" || (state === "off" && Notification.permission !== "denied")) && (
        <button
          type="button"
          onClick={enable}
          className="h-12 rounded-xl border border-sky-700 text-lg font-semibold text-sky-700 dark:border-sky-400 dark:text-sky-400"
        >
          Ativar lembretes
        </button>
      )}
      {state === "active" && <p>Lembretes ativos</p>}
      {message && (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {message}
        </p>
      )}
    </section>
  );
}
