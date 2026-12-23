import { json, sameOriginError } from "../../../_shared/telegram.js";

const HORDE_CHAT_BASE = "https://oai.aihorde.net/v1";

export async function onRequestGet({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;

  const apiKey = String(env?.HORDE_API_KEY || "0000000000").trim();
  let upstream;
  try {
    upstream = await fetch(`${HORDE_CHAT_BASE}/models`, {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
        "X-Title": "FogLabs PricePulse",
      },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return json({ ok: false, code: "aihorde_unreachable", message: "AI Horde non è raggiungibile in questo momento." }, 502);
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    if (upstream.status === 401) {
      return json({ ok: false, code: "aihorde_auth", message: "AI Horde ha rifiutato la chiave configurata. Rimuovi HORDE_API_KEY per tornare alla modalità pubblica anonima oppure correggi il Secret." }, 502);
    }
    return json({ ok: false, code: "aihorde_models_error", message: `AI Horde non ha restituito i modelli (HTTP ${upstream.status}).` }, 502);
  }

  const models = (Array.isArray(data?.data) ? data.data : [])
    .filter((model) => model && typeof model.id === "string" && model.id.trim())
    .map((model) => ({
      id: model.id.slice(0, 180),
      workers: Number(model?.x_horde?.workers || 0),
      queued: Number(model?.x_horde?.queued || 0),
      maxTokens: Number(model?.top_provider?.max_completion_tokens || 0),
      contextLength: Number(model?.context_length || 0),
      supportedParameters: Array.isArray(model?.supported_parameters) ? model.supported_parameters.slice(0, 50) : [],
    }))
    .filter((model) => model.workers > 0);

  return json({
    ok: true,
    provider: "AI Horde public chat front",
    anonymous: !env?.HORDE_API_KEY,
    checkedAt: new Date().toISOString(),
    count: models.length,
    models,
  });
}
