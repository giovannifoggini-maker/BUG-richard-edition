import { json, readJsonRequest, sameOriginError, sendTelegramMessage } from "../../_shared/telegram.js";

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  const { error } = await readJsonRequest(request, 1000);
  if (error) return error;
  try {
    await sendTelegramMessage(env,
      "✅ FOGLABS · PRICEPULSE\nRICHARD EDITION\n\nNotifiche Telegram attive. Riceverai un messaggio quando una scansione rileva un prezzo molto inferiore al riferimento osservato.\n\nQuesto è un messaggio di test: nessun acquisto o azione è stato eseguito."
    );
    return json({ ok: true, message: "Messaggio di test inviato a Telegram." });
  } catch (error) {
    return json({ ok: false, message: error.message || "Invio Telegram non riuscito." }, 502);
  }
}
