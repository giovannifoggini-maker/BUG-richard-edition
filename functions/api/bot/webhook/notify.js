import { isAllowedMarketplaceUrl, identifyStore } from "../../../_shared/parser.js";
import { json, readJsonRequest, sameOriginError, verifyListingProof } from "../../../_shared/telegram.js";
import { sendBotWebhook, webhookConfigured } from "../../../_shared/webhook.js";

const lastByIp = new Map();
const sentFingerprints = new Map();
const COOLDOWN_MS = 15 * 60 * 1000;

function clean(value, max = 180) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export async function onRequestPost({ request, env }) {
  const originError = sameOriginError(request);
  if (originError) return originError;
  if (!webhookConfigured(env)) return json({ ok: false, message: "Webhook bot non configurato." }, 503);
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const nowMs = Date.now();
  const previous = lastByIp.get(ip) || 0;
  if (nowMs - previous < 8000) return json({ ok: false, message: "Attendi qualche secondo prima di un nuovo invio." }, 429);
  lastByIp.set(ip, nowMs);

  const parsed = await readJsonRequest(request, 10000);
  if (parsed.error) return parsed.error;
  const body = parsed.body || {};
  const minDiscount = Math.min(80, Math.max(20, Number(body.minDiscount) || 35));
  const offers = Array.isArray(body.offers) ? body.offers.slice(0, 5) : [];
  const eligible = [];
  for (const offer of offers) {
    const price = Number(offer?.price);
    const reference = Number(offer?.reference);
    const discount = reference > 0 ? ((reference - price) / reference) * 100 : 0;
    const rawUrl = typeof offer?.url === "string" ? offer.url : "";
    const rawTitle = typeof offer?.title === "string" ? offer.title : "";
    const fetchedAt = typeof offer?.fetchedAt === "string" ? offer.fetchedAt : "";
    if (!(Number.isFinite(price) && price > 0 && Number.isFinite(reference) && reference > price && discount >= minDiscount)) continue;
    if (!isAllowedMarketplaceUrl(rawUrl)) continue;
    const url = new URL(rawUrl);
    const title = clean(rawTitle) || "Prodotto senza titolo";
    const proofValid = await verifyListingProof(env, { url: rawUrl, price, title: rawTitle, fetchedAt }, offer?.proof);
    if (!proofValid) continue;
    const fingerprint = `${url.origin}${url.pathname}|${price.toFixed(2)}|${reference.toFixed(2)}`;
    if (nowMs - (sentFingerprints.get(fingerprint) || 0) < COOLDOWN_MS) continue;
    eligible.push({
      title,
      price,
      reference,
      discount,
      currency: /^[A-Z]{3}$/.test(String(offer.currency || "EUR")) ? String(offer.currency || "EUR") : "EUR",
      store: identifyStore(url.hostname) || clean(offer.store, 40) || "Store",
      seller: clean(offer.seller, 75),
      url: url.href,
      riskScore: Math.min(100, Math.max(0, Number(offer.riskScore) || 0)),
      fingerprint,
    });
  }
  if (!eligible.length) return json({ ok: true, sent: false, count: 0, message: "Nessuna nuova anomalia verificata da notificare al bot." });

  const text = [
    "🚨 FOGLABS · PRICEPULSE",
    "RICHARD EDITION — PREZZO ANOMALO",
    `Soglia: ${minDiscount}%`,
    "",
    ...eligible.flatMap((item, index) => [
      ...(index ? ["────────────────"] : []),
      item.title,
      `Prezzo: ${item.price.toFixed(2)} ${item.currency}`,
      `Riferimento: ${item.reference.toFixed(2)} ${item.currency}`,
      `Differenza: -${item.discount.toFixed(1)}%`,
      `Store: ${item.store}`,
      `Venditore: ${item.seller || "non disponibile"}`,
      `Indice segnali: ${item.riskScore}/100 (indicativo)`,
      `Annuncio: ${item.url}`,
      "",
    ]),
    "Verifica sempre annuncio, venditore e protezione acquisti sul marketplace.",
  ].join("\n");
  try {
    await sendBotWebhook(env, {
      source: "FogLabs PricePulse",
      event: "price.anomaly",
      timestamp: new Date().toISOString(),
      text,
      content: text,
      offers: eligible.map(({ fingerprint, ...item }) => item),
    });
    for (const item of eligible) sentFingerprints.set(item.fingerprint, nowMs);
    if (sentFingerprints.size > 2000) {
      for (const [key, stamp] of sentFingerprints) if (nowMs - stamp > 48 * 60 * 60 * 1000) sentFingerprints.delete(key);
    }
    return json({ ok: true, sent: true, count: eligible.length, message: `Webhook bot: ${eligible.length} avviso/i inviato/i.` });
  } catch (error) {
    return json({ ok: false, message: error.message || "Invio webhook bot non riuscito." }, 502);
  }
}
