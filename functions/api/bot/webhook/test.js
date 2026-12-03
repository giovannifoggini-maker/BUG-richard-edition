import { json, sameOriginError } from "../../../_shared/telegram.js";
import { sendBotWebhook, webhookConfigured, webhookTestMessage } from "../../../_shared/webhook.js";

const lastByIp = new Map();
export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  if (!webhookConfigured(env)) return json({ ok: false, message: "Imposta BOT_WEBHOOK_URL come Secret HTTPS su Cloudflare." }, 503);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const last = lastByIp.get(ip) || 0;
  if (Date.now() - last < 10000) return json({ ok: false, message: "Attendi 10 secondi prima di un altro test." }, 429);
  lastByIp.set(ip, Date.now());
  try {
    await sendBotWebhook(env, webhookTestMessage());
    return json({ ok: true, message: "Messaggio di test inviato al webhook bot." });
  } catch (error) {
    return json({ ok: false, message: error.message || "Test webhook non riuscito." }, 502);
  }
}
