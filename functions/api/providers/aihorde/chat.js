import { json, readJsonRequest, sameOriginError } from "../../../_shared/telegram.js";

const HORDE_CHAT_URL = "https://oai.aihorde.net/v1/chat/completions";

function clean(value, max = 8000) {
  return String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim().slice(0, max);
}

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;

  const parsed = await readJsonRequest(request, 14000);
  if (parsed.error) return parsed.error;

  const prompt = clean(parsed.body?.prompt, 8000);
  const model = clean(parsed.body?.model, 180);
  if (prompt.length < 3) return json({ ok: false, message: "Scrivi una richiesta di almeno 3 caratteri." }, 400);
  if (!model) return json({ ok: false, message: "Seleziona un modello AI Horde disponibile." }, 400);

  const apiKey = String(env?.HORDE_API_KEY || "0000000000").trim();
  const payload = {
    model,
    messages: [
      {
        role: "system",
        content: "Sei l'assistente analitico di FogLabs PricePulse. Rispondi in italiano, distingui fatti verificabili da ipotesi, non inventare prezzi, disponibilità o fonti. Quando ricevi risultati web, usa soltanto i dati e i link inclusi nel contesto e segnala ciò che resta da verificare. Fornisci indicazioni pratiche e concise.",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 512,
    temperature: 0.25,
  };

  let upstream;
  try {
    upstream = await fetch(HORDE_CHAT_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Title": "FogLabs PricePulse",
      },
      body: JSON.stringify(payload),
      redirect: "error",
      signal: AbortSignal.timeout(65000),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      return json({ ok: false, code: "aihorde_timeout", message: "AI Horde sta impiegando troppo tempo: la coda dei worker pubblici può essere occupata. Riprova più tardi." }, 504);
    }
    return json({ ok: false, code: "aihorde_unreachable", message: "Connessione ad AI Horde non riuscita." }, 502);
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const upstreamMessage = clean(data?.error?.message || data?.message || data?.detail || "", 260).toLowerCase();
    if (upstream.status === 401) {
      return json({ ok: false, code: "aihorde_auth", message: "AI Horde ha rifiutato la chiave configurata. Controlla HORDE_API_KEY oppure rimuovilo per usare la modalità anonima pubblica." }, 502);
    }
    if (upstream.status === 429 || /toomanyprompts|rate.?limit|too many requests/.test(upstreamMessage)) {
      return json({ ok: false, code: "aihorde_busy", message: "La coda pubblica AI Horde è piena per ora. Attendi e riprova." }, 429);
    }
    if (upstream.status === 503 || /queue_unavailable|no eligible worker|no_worker/.test(upstreamMessage)) {
      return json({ ok: false, code: "aihorde_no_workers", message: "Al momento non ci sono worker pubblici disponibili per questo modello. Aggiorna i modelli e scegline uno online." }, 503);
    }
    if (upstream.status === 404) {
      return json({ ok: false, code: "aihorde_model_missing", message: "Il modello selezionato non è più disponibile. Aggiorna la lista dei modelli." }, 404);
    }
    return json({ ok: false, code: "aihorde_error", message: `AI Horde ha rifiutato la richiesta (HTTP ${upstream.status}).` }, 502);
  }

  const answer = data?.choices?.[0]?.message?.content;
  const text = typeof answer === "string" ? answer.trim() : "";
  if (!text) return json({ ok: false, code: "aihorde_empty", message: "Il worker ha terminato senza restituire testo. Prova con un altro modello." }, 502);

  return json({
    ok: true,
    provider: "AI Horde",
    model: clean(data?.model || model, 180),
    text: text.slice(0, 12000),
    usage: data?.usage && typeof data.usage === "object" ? {
      promptTokens: Number(data.usage.prompt_tokens || 0),
      completionTokens: Number(data.usage.completion_tokens || 0),
      totalTokens: Number(data.usage.total_tokens || 0),
    } : null,
    anonymous: !env?.HORDE_API_KEY,
    completedAt: new Date().toISOString(),
  });
}
