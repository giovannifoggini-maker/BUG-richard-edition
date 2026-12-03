import { identifyStore, isAllowedMarketplaceUrl, parseProductHtml } from "../_shared/parser.js";
import { createListingProof } from "../_shared/telegram.js";

const MAX_URLS = 5;
const MAX_HTML_BYTES = 1_200_000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function allowedUrl(value) {
  if (!isAllowedMarketplaceUrl(value)) return null;
  const url = new URL(value);
  url.hash = "";
  return url;
}

async function readLimited(response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let output = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_HTML_BYTES) {
      await reader.cancel();
      throw new Error("Pagina troppo grande per l'analisi automatica (limite 1,2 MB).");
    }
    output += decoder.decode(value, { stream: true });
  }
  output += decoder.decode();
  return output;
}

function looksLikeChallenge(html) {
  const t = html.slice(0, 250000).toLowerCase();
  return /captcha|robot check|verify you are human|unusual traffic|access denied|automated access|checking your browser/.test(t);
}

async function fetchProductPage(rawUrl) {
  let current = allowedUrl(rawUrl);
  if (!current) return { ok: false, code: "unsupported_url", message: "Link non supportato. Usa una pagina HTTPS di Amazon.it, eBay.it, AliExpress, Temu, MediaWorld o Unieuro." };

  let response;
  for (let hop = 0; hop <= 3; hop++) {
    response = await fetch(current.href, {
      method: "GET",
      redirect: "manual",
      headers: {
        "Accept": "text/html,application/xhtml+xml,application/ld+json;q=0.9,*/*;q=0.7",
        "Accept-Language": "it-IT,it;q=0.9,en;q=0.7",
        "Cache-Control": "no-cache",
      },
      signal: AbortSignal.timeout(12000),
    });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const location = response.headers.get("Location");
      if (!location || hop === 3) return { ok: false, code: "redirect_limit", message: "La pagina ha troppi reindirizzamenti." };
      const next = new URL(location, current);
      const validated = allowedUrl(next.href);
      if (!validated) return { ok: false, code: "redirect_outside_store", message: "Lo store reindirizza a un dominio esterno non autorizzato; scansione interrotta per sicurezza." };
      current = validated;
      continue;
    }
    break;
  }

  if (!response || !response.ok) {
    const status = response?.status || 0;
    if (status === 403 || status === 429 || status === 503) {
      return { ok: false, code: "store_blocked", message: `Lo store ha rifiutato la lettura automatica (HTTP ${status}). Non ho inventato dati: apri la pagina e riprova più tardi.` };
    }
    if (status === 404 || status === 410) return { ok: false, code: "listing_missing", message: `La pagina non è disponibile (HTTP ${status}); il link potrebbe essere scaduto.` };
    return { ok: false, code: "upstream_error", message: `Impossibile leggere la pagina (HTTP ${status || "nessuna risposta"}).` };
  }

  const contentType = response.headers.get("content-type") || "";
  if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
    return { ok: false, code: "not_html", message: "Il link non restituisce una pagina prodotto HTML leggibile." };
  }

  let html;
  try {
    html = await readLimited(response);
  } catch (error) {
    return { ok: false, code: "page_too_large", message: error.message };
  }
  if (looksLikeChallenge(html)) {
    return { ok: false, code: "bot_challenge", message: "Lo store mostra una verifica anti-bot. PricePulse non tenta di aggirarla e non usa dati simulati." };
  }

  const product = parseProductHtml(html, current.href);
  if (!product.title || !(product.price > 0)) {
    return { ok: false, code: "product_data_unavailable", message: "La pagina non espone titolo e prezzo in un formato leggibile. Nessun dato è stato inventato." };
  }

  return {
    ok: true,
    code: "live_data",
    store: identifyStore(current.hostname),
    fetchedAt: new Date().toISOString(),
    finalUrl: current.href,
    product,
  };
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/inspect") return json({ ok: false, message: "Not found" }, 404);
  return json({ ok: true, engine: "FogLabs PricePulse live page parser", mode: "public_product_pages", supportedStores: ["Amazon.it", "eBay.it", "AliExpress", "Temu", "MediaWorld", "Unieuro"] });
}

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) return json({ ok: false, message: "Richiesta cross-origin non consentita." }, 403);
    } catch {
      return json({ ok: false, message: "Header Origin non valido." }, 403);
    }
  }
  if (!/application\/json/i.test(request.headers.get("Content-Type") || "")) return json({ ok: false, message: "Content-Type deve essere application/json." }, 415);
  const contentLength = Number(request.headers.get("Content-Length") || 0);
  if (contentLength > 16000) return json({ ok: false, message: "Richiesta troppo grande." }, 413);

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, message: "Corpo JSON non valido." }, 400);
  }

  const urls = Array.isArray(body?.urls) ? body.urls : [];
  if (!urls.length || urls.length > MAX_URLS || urls.some(u => typeof u !== "string" || u.length > 2000)) {
    return json({ ok: false, message: `Inserisci da 1 a ${MAX_URLS} link, uno per prodotto.` }, 400);
  }

  const results = await Promise.all(urls.map(async url => {
    try {
      const result = await fetchProductPage(url);
      if (result.ok && result.product && (env?.PRICEPULSE_SIGNING_SECRET || env?.TELEGRAM_BOT_TOKEN || env?.BOT_WEBHOOK_TOKEN)) {
        result.notificationProof = await createListingProof(env, {
          url: result.finalUrl,
          price: result.product.price,
          title: result.product.title,
          fetchedAt: result.fetchedAt,
        });
      }
      return { inputUrl: url, ...result };
    } catch (error) {
      return { inputUrl: url, ok: false, code: "fetch_failed", message: "Errore temporaneo durante la lettura della pagina. Riprova più tardi." };
    }
  }));

  return json({ ok: true, checkedAt: new Date().toISOString(), results });
}
