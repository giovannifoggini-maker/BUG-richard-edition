/**
 * Fonti RSS/XML. Nessuno scraping di pagine HTML o bypass anti-bot:
 * aggiungere solo feed pubblici/consentiti e rispettarne termini e limiti.
 */
const USER_AGENT = "FogLabsDealRadar/1.0 (+https://developers.cloudflare.com/workers/)";

function decodeXml(value = "") {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function tagValue(xml, tag) {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, "i");
  return decodeXml(xml.match(re)?.[1]?.trim() || "");
}

function attrValue(xml, tag, attr) {
  const re = new RegExp(`<${tag}\\b[^>]*\\b${attr}=["']([^"']+)["'][^>]*>`, "i");
  return decodeXml(xml.match(re)?.[1] || "");
}

function stripHtml(value = "") {
  return decodeXml(value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ")).trim();
}

function parsePrice(value) {
  if (!value) return null;
  const match = String(value).replace(/\s/g, "").match(/(?:€|EUR)?([0-9]{1,5}(?:[.,][0-9]{1,2})?)(?:€|EUR)?/i);
  if (!match) return null;
  const normalized = match[1].includes(",")
    ? match[1].replace(/\./g, "").replace(",", ".")
    : match[1];
  const n = Number(normalized);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function extractPrices(text) {
  // Supporta formati comuni: "99,90 € (129,90 €)" e "da 129,90€ a 99,90€".
  const values = [...String(text).matchAll(/(?:€\s*)?(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|EUR)/gi)]
    .map(m => parsePrice(m[1])).filter(Boolean);
  return values.slice(0, 2);
}

function storeFromUrl(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host.split(".").slice(-2, -1)[0] || host;
  } catch {
    return "Fonte RSS";
  }
}

function itemBlocks(xml) {
  const rss = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map(m => m[0]);
  const atom = [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map(m => m[0]);
  return rss.length ? rss : atom;
}

function parseItem(block, feedUrl) {
  const title = stripHtml(tagValue(block, "title"));
  const link = tagValue(block, "link") || attrValue(block, "link", "href");
  const description = stripHtml(tagValue(block, "description") || tagValue(block, "summary") || tagValue(block, "content"));
  if (!title || !link || !/^https?:\/\//i.test(link)) return null;

  const priceCandidates = extractPrices(`${title} ${description}`);
  const currentPrice = priceCandidates.length ? priceCandidates.at(-1) : null;
  const oldPrice = priceCandidates.length > 1 ? priceCandidates[0] : null;
  const discountPercentage = currentPrice && oldPrice && oldPrice > currentPrice
    ? Math.round((1 - currentPrice / oldPrice) * 100)
    : null;

  return {
    id: `${storeFromUrl(link)}:${link.split("?")[0]}`,
    title: title.slice(0, 240),
    currentPrice,
    oldPrice,
    discountPercentage,
    store: storeFromUrl(link),
    url: link,
    timestamp: Date.now(),
    source: feedUrl
  };
}

export async function fetchDeals(env) {
  const feeds = (env.RSS_FEEDS || "").split(",").map(s => s.trim()).filter(Boolean);
  const maxItems = Math.max(1, Math.min(100, Number(env.MAX_FEED_ITEMS || 40)));
  const results = [];

  const settled = await Promise.allSettled(feeds.map(async feedUrl => {
    const response = await fetch(feedUrl, {
      headers: { "User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml" },
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error(`RSS ${response.status}: ${feedUrl}`);
    const xml = await response.text();
    return itemBlocks(xml).slice(0, maxItems).map(block => parseItem(block, feedUrl)).filter(Boolean);
  }));

  for (const result of settled) {
    if (result.status === "fulfilled") results.push(...result.value);
    else console.warn("Feed non disponibile:", String(result.reason));
  }

  // Deduplica all'interno della stessa esecuzione.
  return [...new Map(results.map(item => [item.id, item])).values()];
}

export function filterDeals(deals, env) {
  const keywords = (env.KEYWORDS || "").split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  const minimum = Math.max(0, Math.min(99, Number(env.MIN_DISCOUNT || 0)));
  return deals.filter(deal => {
    const keywordMatch = !keywords.length || keywords.some(word => deal.title.toLowerCase().includes(word));
    const discountMatch = deal.discountPercentage !== null && deal.discountPercentage >= minimum;
    // Se il feed non pubblica un prezzo confrontabile, non inventiamo uno sconto.
    return keywordMatch && discountMatch && deal.currentPrice !== null;
  });
}
