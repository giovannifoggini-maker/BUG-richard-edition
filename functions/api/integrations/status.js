import { configured as telegramConfigured, json } from "../../_shared/telegram.js";
import { webhookConfigured } from "../../_shared/webhook.js";

export async function onRequestGet({ env }) {
  const proofReady = Boolean(env?.PRICEPULSE_SIGNING_SECRET || env?.TELEGRAM_BOT_TOKEN || env?.BOT_WEBHOOK_TOKEN);
  return json({
    ok: true,
    integrations: {
      pageScanner: { configured: true, label: "Lettura pagine supportate" },
      serpapi: { configured: Boolean(env?.SERPAPI_API_KEY), label: "Google Shopping tramite SerpApi" },
      telegram: { configured: telegramConfigured(env), label: "Telegram Bot API" },
      webhookBot: { configured: webhookConfigured(env), label: "Webhook bot personalizzato", proofReady },
    },
    secretHandling: "I Secret server-side non vengono restituiti al browser. SerpApi accetta anche una chiave inviata per una singola richiesta, senza persistenza lato app.",
  });
}
