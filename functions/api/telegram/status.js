import { configured, json } from "../../_shared/telegram.js";

export async function onRequestGet({ env }) {
  return json({
    ok: true,
    configured: configured(env),
    message: configured(env)
      ? "Notifiche Telegram configurate sul server."
      : "Configura TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID nei Secrets Cloudflare.",
  });
}
