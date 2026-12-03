import { json, readJsonRequest, sameOriginError, createListingProof } from "../../../_shared/telegram.js";
import { isAllowedMarketplaceUrl } from "../../../_shared/parser.js";

function text(value, max = 240) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || url.username || url.password) return "";
    return url.href;
  } catch {
    return "";
  }
}

function numeric(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n < 100000000 ? n : null;
}

function currencyFromPrice(value) {
  const s = String(value || "");
  if (s.includes("€") || /\bEUR\b/i.test(s)) return "EUR";
  if (s.includes("£") || /\bGBP\b/i.test(s)) return "GBP";
  if (s.includes("$") || /\bUSD\b/i.test(s)) return "USD";
  return "EUR";
}

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  if (!/application\/json/i.test(request.headers.get("Content-Type") || "")) {
    return json({ ok: false, message: "Content-Type deve essere application/json." }, 415);
  }
  const parsed = await readJsonRequest(request, 3000);
  if (parsed.error) return parsed.error;
  const query = text(parsed.body?.query, 160);
  if (query.length < 3) return json({ ok: false, message: "Inserisci una ricerca di almeno 3 caratteri." }, 400);

  // A user may enter their own key in the UI for this request only. It is not
  // persisted, returned, or placed in browser storage. A Cloudflare Secret is
  // still supported as a fallback for users who prefer server configuration.
  const requestKey = typeof parsed.body?.apiKey === "string" ? parsed.body.apiKey.trim() : "";
  if (requestKey.length > 250 || /[\u0000-\u001f\u007f]/.test(requestKey)) {
    return json({ ok: false, message: "La chiave API inserita non ha un formato valido." }, 400);
  }
  const apiKey = requestKey || String(env?.SERPAPI_API_KEY || "").trim();
  if (!apiKey) {
    return json({ ok: false, code: "provider_not_configured", message: "Inserisci la tua API key SerpApi nel riquadro Integrazioni oppure configura SERPAPI_API_KEY come Secret su Cloudflare." }, 503);
  }

  const endpoint = new URL("https://serpapi.com/search.json");
  endpoint.searchParams.set("engine", "google_shopping");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("gl", "it");
  endpoint.searchParams.set("hl", "it");
  endpoint.searchParams.set("api_key", apiKey);

  let upstream;
  try {
    upstream = await fetch(endpoint.href, { headers: { Accept: "application/json" }, redirect: "error", signal: AbortSignal.timeout(18000) });
  } catch {
    return json({ ok: false, message: "Il provider di ricerca non è raggiungibile in questo momento." }, 502);
  }
  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || data?.error) {
    const upstreamMessage = text(data?.error, 220).toLowerCase();
    if (upstream.status === 401 || /invalid api key|api key/i.test(upstreamMessage)) {
      return json({ ok: false, message: "SerpApi non ha accettato la chiave inserita o quella configurata sul server. Controlla la chiave e lo stato del tuo account." }, 502);
    }
    if (/monthly searches|limit|quota|plan/i.test(upstreamMessage)) {
      return json({ ok: false, message: "La quota o il limite del provider è stato raggiunto. Controlla il piano SerpApi." }, 429);
    }
    return json({ ok: false, message: "SerpApi ha restituito un errore. Verifica la chiave e la disponibilità del provider." }, 502);
  }

  const rawResults = Array.isArray(data.shopping_results) ? data.shopping_results : [];
  const checkedAt = new Date().toISOString();
  const normalized = rawResults.slice(0, 40).map((item, index) => {
    const price = numeric(item.extracted_price) ?? numeric(item.price);
    const oldPrice = numeric(item.extracted_old_price) ?? numeric(item.old_price);
    return {
      id: text(item.product_id || `${index}-${item.title}`, 100),
      productId: text(item.product_id, 100),
      title: text(item.title, 240),
      price,
      oldPrice,
      currency: currencyFromPrice(item.price),
      source: text(item.source, 100),
      link: safeHttpsUrl(item.product_link || item.link || item.serpapi_immersive_product_api),
      rating: numeric(item.rating),
      reviews: numeric(item.reviews),
      snippet: text(item.snippet, 500),
      delivery: text(item.delivery, 180),
      thumbnail: safeHttpsUrl(item.thumbnail),
      providerTag: text(item.tag || (Array.isArray(item.extensions) ? item.extensions.join(" · ") : ""), 120),
      multipleSources: item.multiple_sources === true,
      fetchedAt: checkedAt,
    };
  }).filter(item => item.title && item.price && item.link);
  const results = await Promise.all(normalized.map(async item => {
    if (isAllowedMarketplaceUrl(item.link)) {
      item.notificationProof = await createListingProof(env, {
        url: item.link, price: item.price, title: item.title, fetchedAt: item.fetchedAt,
      });
    }
    return item;
  }));

  return json({ ok: true, provider: "SerpApi Google Shopping", query, checkedAt, count: results.length, results });
}
