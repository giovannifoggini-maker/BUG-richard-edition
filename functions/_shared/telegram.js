export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function sameOriginError(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  try {
    if (new URL(origin).origin !== new URL(request.url).origin) {
      return json({ ok: false, message: "Richiesta cross-origin non consentita." }, 403);
    }
  } catch {
    return json({ ok: false, message: "Header Origin non valido." }, 403);
  }
  return null;
}

export function configured(env) {
  return Boolean(env?.TELEGRAM_BOT_TOKEN && env?.TELEGRAM_CHAT_ID);
}

export async function sendTelegramMessage(env, text) {
  if (!configured(env)) {
    throw new Error("Configura TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID come Secrets su Cloudflare Pages.");
  }
  const token = String(env.TELEGRAM_BOT_TOKEN);
  const chatId = String(env.TELEGRAM_CHAT_ID);
  if (!/^\d{5,20}$/.test(chatId) && !/^-\d{5,20}$/.test(chatId)) {
    throw new Error("TELEGRAM_CHAT_ID non sembra un ID chat numerico valido.");
  }
  if (token.length < 25 || token.length > 200 || !/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
    throw new Error("TELEGRAM_BOT_TOKEN non ha un formato valido.");
  }

  const endpoint = `https://api.telegram.org/bot${token}/sendMessage`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text: String(text).slice(0, 3900),
      disable_web_page_preview: true,
    }),
    signal: AbortSignal.timeout(10000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok !== true) {
    // Do not echo the upstream response: it can contain details that should remain private.
    const description = String(data.description || "").toLowerCase();
    if (response.status === 401) throw new Error("Telegram non ha accettato il token del bot. Ricontrolla TELEGRAM_BOT_TOKEN.");
    if (response.status === 400 && description.includes("chat not found")) throw new Error("Chat non trovata: apri il bot su Telegram e invia /start, poi verifica TELEGRAM_CHAT_ID.");
    throw new Error(`Telegram non ha accettato il messaggio (HTTP ${response.status || "errore"}).`);
  }
  return { messageId: data.result?.message_id || null };
}

export async function readJsonRequest(request, maxBytes = 12000) {
  if (!/application\/json/i.test(request.headers.get("Content-Type") || "")) {
    return { error: json({ ok: false, message: "Content-Type deve essere application/json." }, 415) };
  }
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > maxBytes) return { error: json({ ok: false, message: "Richiesta troppo grande." }, 413) };
  try {
    const body = await request.json();
    if (JSON.stringify(body).length > maxBytes) return { error: json({ ok: false, message: "Richiesta troppo grande." }, 413) };
    return { body };
  } catch {
    return { error: json({ ok: false, message: "Corpo JSON non valido." }, 400) };
  }
}


function proofPayload({ url, price, title, fetchedAt }) {
  return [String(url), Number(price).toFixed(2), String(title), String(fetchedAt)].join("\n");
}

function bytesToHex(bytes) {
  return [...new Uint8Array(bytes)].map(value => value.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret, value) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(String(secret)),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value));
  return bytesToHex(signature);
}

// A server-signed proof prevents the public notify route from accepting
// hand-crafted price/title/URL payloads that were never read by /api/inspect.
export function listingProofSecret(env) {
  return env?.PRICEPULSE_SIGNING_SECRET || env?.TELEGRAM_BOT_TOKEN || env?.BOT_WEBHOOK_TOKEN || "";
}

export async function createListingProof(env, listing) {
  const secret = listingProofSecret(env);
  if (!secret) return "";
  try {
    return await hmacHex(secret, proofPayload(listing));
  } catch {
    return "";
  }
}

export async function verifyListingProof(env, listing, proof) {
  const secret = listingProofSecret(env);
  if (!secret || typeof proof !== "string" || !/^[a-f0-9]{64}$/i.test(proof)) return false;
  try {
    const expected = await hmacHex(secret, proofPayload(listing));
    if (expected.length !== proof.length) return false;
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ proof.toLowerCase().charCodeAt(i);
    return mismatch === 0;
  } catch {
    return false;
  }
}
