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
  if (s.includes("$")) return "USD";
  if (/\bUSD\b/i.test(s)) return "USD";
  if (/\bCAD\b/i.test(s)) return "CAD";
  if (/\bAUD\b/i.test(s)) return "AUD";
  if (/\bCHF\b/i.test(s)) return "CHF";
  return "EUR";
}

function searchError(status, data) {
  const upstreamMessage = text(data?.error || data?.message || "", 260).toLowerCase();
  if (status === 401 || status === 403 || /invalid api key|api key/i.test(upstreamMessage)) {
    return json({ ok: false, code: "provider_auth", message: "SerpApi non ha accettato la chiave inserita o quella configurata sul server. Controlla la chiave e lo stato del tuo account." }, 502);
  }
  if (status === 429 || /monthly searches|limit|quota|plan/i.test(upstreamMessage)) {
    return json({ ok: false, code: "provider_quota", message: "La quota o il limite SerpApi è stato raggiunto. Controlla il piano e le ricerche residue del tuo account." }, 429);
  }
  return json({ ok: false, code: "provider_upstream_error", message: `SerpApi ha restituito un errore (HTTP ${status || "non disponibile"}). Controlla chiave, quota e stato del servizio.` }, 502);
}

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;

  const parsed = await readJsonRequest(request, 3000);
  if (parsed.error) return parsed.error;
  const query = text(parsed.body?.query, 160);
  const mode = parsed.body?.mode === "web" ? "web" : "shopping";
  if (query.length < 3) return json({ ok: false, message: "Inserisci una ricerca di almeno 3 caratteri." }, 400);

  // A user may enter their own key in the UI for this request only. It is not
  // persisted or returned. A Cloudflare Secret remains the safer fallback.
  const requestKey = typeof parsed.body?.apiKey === "string" ? parsed.body.apiKey.trim() : "";
  if (requestKey.length > 250 || /[\u0000-\u001f\u007f]/.test(requestKey)) {
    return json({ ok: false, message: "La chiave API inserita non ha un formato valido." }, 400);
  }
  const apiKey = requestKey || String(env?.SERPAPI_API_KEY || "").trim();
  if (!apiKey) {
    return json({ ok: false, code: "provider_not_configured", message: "Inserisci la tua API key SerpApi nel riquadro Integrazioni oppure configura SERPAPI_API_KEY come Secret su Cloudflare." }, 503);
  }

  const endpoint = new URL("https://serpapi.com/search.json");
  endpoint.searchParams.set("engine", mode === "web" ? "google" : "google_shopping");
  endpoint.searchParams.set("q", query);
  endpoint.searchParams.set("gl", "it");
  endpoint.searchParams.set("hl", "it");
  endpoint.searchParams.set("api_key", apiKey);
  if (mode === "web") endpoint.searchParams.set("num", "10");

  let upstream;
  try {
    upstream = await fetch(endpoint.href, {
      headers: { Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      return json({ ok: false, code: "provider_timeout", message: "SerpApi non ha risposto entro il limite di tempo. Riprova tra poco." }, 504);
    }
    return json({ ok: false, code: "provider_unreachable", message: "Il provider di ricerca non è raggiungibile in questo momento." }, 502);
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok || data?.error) return searchError(upstream.status, data);

  const checkedAt = new Date().toISOString();
  if (mode === "web") {
    const rawResults = Array.isArray(data.organic_results) ? data.organic_results : [];
    const results = rawResults.slice(0, 15).map((item, index) => {
      const link = safeHttpsUrl(item.link);
      let host = "";
      try { host = new URL(link).hostname.replace(/^www\./, ""); } catch { /* invalid link is filtered below */ }
      return {
        id: text(item.position || `${index}-${item.title}`, 100),
        title: text(item.title, 240),
        snippet: text(item.snippet || item.rich_snippet?.top?.extensions?.join(" · "), 700),
        link,
        source: text(item.source || host, 100),
        displayedLink: text(item.displayed_link || host, 180),
        date: text(item.date, 80),
        fetchedAt: checkedAt,
      };
    }).filter((item) => item.title && item.link);

    return json({ ok: true, mode: "web", provider: "SerpApi Google Search", query, checkedAt, count: results.length, results });
  }

  const rawResults = Array.isArray(data.shopping_results) ? data.shopping_results : [];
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
  }).filter((item) => item.title && item.price && item.link);

  const results = await Promise.all(normalized.map(async (item) => {
    if (isAllowedMarketplaceUrl(item.link)) {
      item.notificationProof = await createListingProof(env, {
        url: item.link, price: item.price, title: item.title, fetchedAt: item.fetchedAt,
      });
    }
    return item;
  }));

  return json({ ok: true, mode: "shopping", provider: "SerpApi Google Shopping", query, checkedAt, count: results.length, results });
}
