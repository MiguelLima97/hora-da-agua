import { createHash, timingSafeEqual } from "node:crypto";
import webpush from "web-push";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { runReminder, type Send } from "@/lib/reminder";
import { secondsToEndOfHour } from "@/lib/reminder-rules";

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Chamada pelo agendador da Vercel (vercel.json), que envia o CRON_SECRET. */
export async function GET(request: Request) {
  const given = digest(request.headers.get("authorization") ?? "");
  if (!timingSafeEqual(given, digest(`Bearer ${env("CRON_SECRET")}`))) {
    return new Response(null, { status: 401 });
  }

  const now = new Date();
  const appUrl = env("APP_URL");
  // Confere as chaves e o endereço (tem de ser https) já aqui: no envio, o erro viraria só "failed".
  webpush.setVapidDetails(appUrl, env("VAPID_PUBLIC_KEY"), env("VAPID_PRIVATE_KEY"));
  const options = { urgency: "high" as const, TTL: secondsToEndOfHour(now), timeout: 10_000 };
  // Formato declarativo do WebKit; public/sw.js lê o mesmo.
  const send: Send = async (subscription, body) => {
    const { endpoint, p256dh, auth } = subscription;
    await webpush.sendNotification(
      { endpoint, keys: { p256dh, auth } },
      JSON.stringify({
        web_push: 8030,
        notification: { title: "Hora de beber água", body, navigate: new URL("/", appUrl).href },
      }),
      options,
    );
  };

  const result = await runReminder(db(), send, now);
  console.log("Lembrete:", result);
  return Response.json({ result });
}
