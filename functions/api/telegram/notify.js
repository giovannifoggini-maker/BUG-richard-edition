import { isAllowedMarketplaceUrl, identifyStore } from "../../_shared/parser.js";
import { json, readJsonRequest, sameOriginError, sendTelegramMessage, verifyListingProof } from "../../_shared/telegram.js";

// Best-effort per-isolate throttling. The browser also stores sent fingerprints,
// so repeatedly scanning the same unchanged price will not resend alerts.
const lastRequestByIp = new Map();
const sentFingerprints = new Map();
const COOLDOWN_MS = 15 * 60 * 1000;
const MIN_REQUEST_GAP_MS = 8000;

function clean(value, max) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function validCurrency(value) {
  const currency = String(value || "EUR").toUpperCase();
  return /^[A-Z]{3}$/.test(currency) ? currency : "EUR";
}

function formatPrice(value, currency) {
  return `${Number(value).toFixed(2)} ${currency}`;
}

function ipKey(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;

  const ip = ipKey(request);
  const time = Date.now();
  const previousRequest = lastRequestByIp.get(ip) || 0;
  if (time - previousRequest < MIN_REQUEST_GAP_MS) {
    return json({ ok: false, message: "Attendi qualche secondo prima di un altro invio Telegram." }, 429);
  }
  lastRequestByIp.set(ip, time);
  if (lastRequestByIp.size > 1000) {
    for (const [key, stamp] of lastRequestByIp) if (time - stamp > 60 * 60 * 1000) lastRequestByIp.delete(key);
  }

  const parsed = await readJsonRequest(request, 10000);
  if (parsed.error) return parsed.error;
  const body = parsed.body || {};
  const offers = Array.isArray(body.offers) ? body.offers.slice(0, 5) : [];
  const minDiscount = Math.min(80, Math.max(20, Number(body.minDiscount) || 35));
  if (!offers.length) return json({ ok: false, message: "Nessuna offerta da notificare." }, 400);

  const eligible = [];
  const skipped = [];
  for (const offer of offers) {
    const price = Number(offer?.price);
    const reference = Number(offer?.reference);
    const discount = reference > 0 ? ((reference - price) / reference) * 100 : 0;
    const rawUrl = typeof offer?.url === "string" ? offer.url : "";
    if (!(Number.isFinite(price) && price > 0 && Number.isFinite(reference) && reference > price && discount >= minDiscount)) {
      skipped.push("soglia prezzo non raggiunta");
      continue;
    }
    if (!isAllowedMarketplaceUrl(rawUrl)) {
      skipped.push("link non supportato");
      continue;
    }
    const url = new URL(rawUrl);
    const store = identifyStore(url.hostname) || clean(offer.store, 40) || "Store";
    const currency = validCurrency(offer.currency);
    const rawTitle = typeof offer?.title === "string" ? offer.title : "";
    const title = clean(rawTitle, 150) || "Prodotto senza titolo";
    const fetchedAt = typeof offer?.fetchedAt === "string" ? offer.fetchedAt : "";
    const proofValid = await verifyListingProof(env, { url: rawUrl, price, title: rawTitle, fetchedAt }, offer?.proof);
    if (!proofValid) {
      skipped.push("prova di scansione non valida o assente");
      continue;
    }
    const seller = clean(offer.seller, 75);
    const riskScore = Math.min(100, Math.max(0, Number(offer.riskScore) || 0));
    const fingerprint = `${url.origin}${url.pathname}|${price.toFixed(2)}|${reference.toFixed(2)}`;
    const priorSent = sentFingerprints.get(fingerprint) || 0;
    if (time - priorSent < COOLDOWN_MS) {
      skipped.push("notifica già inviata di recente");
      continue;
    }
    eligible.push({ title, price, reference, discount, store, currency, seller, riskScore, url: url.href, fingerprint });
  }

  if (!eligible.length) {
    return json({ ok: true, sent: false, count: 0, message: "Nessun nuovo calo prezzo oltre la soglia configurata.", skipped: skipped.length });
  }

  const lines = [
    "🚨 FOGLABS · PRICEPULSE",
    "RICHARD EDITION — PREZZO ANOMALO",
    `Soglia configurata: ${minDiscount}%`,
    "",
  ];
  for (const [index, item] of eligible.entries()) {
    if (index) lines.push("", "────────────────");
    lines.push(
      item.title,
      `Prezzo rilevato: ${formatPrice(item.price, item.currency)}`,
      `Riferimento: ${formatPrice(item.reference, item.currency)}`,
      `Differenza: -${item.discount.toFixed(1)}%`,
      `Store: ${item.store}`,
      item.seller ? `Venditore indicato: ${item.seller}` : "Venditore: dato non disponibile",
      `Indice segnali complessivo: ${item.riskScore}/100 (indicativo)`,
      `Annuncio: ${item.url}`,
    );
  }
  lines.push("", "Nota: anomalia rispetto al riferimento osservato; non prova un errore intenzionale o una truffa. Verifica l'annuncio sul marketplace.");

  try {
    await sendTelegramMessage(env, lines.join("\n"));
    for (const item of eligible) sentFingerprints.set(item.fingerprint, time);
    if (sentFingerprints.size > 2000) {
      for (const [key, stamp] of sentFingerprints) if (time - stamp > 48 * 60 * 60 * 1000) sentFingerprints.delete(key);
    }
    return json({ ok: true, sent: true, count: eligible.length, skipped: skipped.length, message: `Notifica Telegram inviata (${eligible.length} offerte).` });
  } catch (error) {
    return json({ ok: false, message: error.message || "Invio Telegram non riuscito." }, 502);
  }
}
