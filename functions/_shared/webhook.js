import { json } from "./telegram.js";

export function webhookConfigured(env) {
  if (!env?.BOT_WEBHOOK_URL) return false;
  try {
    const url = new URL(String(env.BOT_WEBHOOK_URL));
    return url.protocol === "https:" && !url.username && !url.password && !isLocalHost(url.hostname);
  } catch {
    return false;
  }
}

function isLocalHost(hostname) {
  const host = String(hostname || "").toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(host)) return true;
  const match = host.match(/^172\.(\d+)\./);
  return Boolean(match && Number(match[1]) >= 16 && Number(match[1]) <= 31);
}

export async function sendBotWebhook(env, payload) {
  if (!webhookConfigured(env)) {
    throw new Error("Webhook bot non configurato: imposta BOT_WEBHOOK_URL come Secret HTTPS su Cloudflare.");
  }
  const url = new URL(String(env.BOT_WEBHOOK_URL));
  const headers = { "Content-Type": "application/json", "Accept": "application/json" };
  if (env?.BOT_WEBHOOK_TOKEN) headers.Authorization = `Bearer ${String(env.BOT_WEBHOOK_TOKEN)}`;
  let response;
  try {
    response = await fetch(url.href, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new Error("Il webhook bot non è raggiungibile o ha rifiutato il collegamento HTTPS.");
  }
  if (!response.ok) throw new Error(`Il webhook bot ha risposto con HTTP ${response.status}.`);
  return { status: response.status };
}

export function webhookTestMessage() {
  const text = "✅ FOGLABS · PRICEPULSE\nRICHARD EDITION\n\nWebhook bot collegato correttamente. Questo è un messaggio di test.";
  return { source: "FogLabs PricePulse", event: "connection.test", timestamp: new Date().toISOString(), text, content: text, offers: [] };
}

export function webhookUnavailableResponse() {
  return json({ ok: false, message: "Webhook bot non configurato." }, 503);
}
