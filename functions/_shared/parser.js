const STORE_HOSTS = [
  { base: "amazon.it", label: "Amazon" },
  { base: "ebay.it", label: "eBay" },
  { base: "aliexpress.com", label: "AliExpress" },
  { base: "temu.com", label: "Temu" },
  { base: "mediaworld.it", label: "MediaWorld" },
  { base: "unieuro.it", label: "Unieuro" },
];

export function identifyStore(hostname) {
  const host = String(hostname || "").toLowerCase().replace(/^www\./, "");
  return STORE_HOSTS.find(({ base }) => host === base || host.endsWith(`.${base}`))?.label || null;
}

export function isAllowedMarketplaceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && (!url.port || url.port === "443") && !url.username && !url.password && Boolean(identifyStore(url.hostname));
  } catch {
    return false;
  }
}

function decodeEntities(value) {
  return String(value ?? "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function text(value, max = 5000) {
  if (value == null) return "";
  if (typeof value === "object" && !Array.isArray(value)) {
    value = value.name || value.value || value.url || "";
  }
  if (Array.isArray(value)) value = value.map(v => text(v, 500)).filter(Boolean).join(", ");
  return decodeEntities(String(value)).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

function getAttribute(tag, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = tag.match(new RegExp(`(?:^|\\s)${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? (match[1] ?? match[2] ?? match[3] ?? "") : "";
}

function collectMeta(html) {
  const data = Object.create(null);
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const key = getAttribute(tag, "property") || getAttribute(tag, "name") || getAttribute(tag, "itemprop");
    const value = getAttribute(tag, "content") || getAttribute(tag, "value");
    if (key && value && !data[key.toLowerCase()]) data[key.toLowerCase()] = value;
  }
  return data;
}

function parsePrice(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (value == null) return null;
  let raw = String(value).replace(/[^\d.,-]/g, "").trim();
  if (!raw) return null;
  if (raw.includes(",") && raw.includes(".")) {
    if (raw.lastIndexOf(",") > raw.lastIndexOf(".")) raw = raw.replace(/\./g, "").replace(",", ".");
    else raw = raw.replace(/,/g, "");
  } else if (raw.includes(",")) {
    raw = raw.replace(/\./g, "").replace(",", ".");
  }
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 && n < 100000000 ? n : null;
}

function asArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function findProduct(node, depth = 0) {
  if (depth > 12 || node == null) return null;
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findProduct(child, depth + 1);
      if (found) return found;
    }
    return null;
  }
  if (typeof node !== "object") return null;
  const types = asArray(node["@type"]).map(v => String(v).toLowerCase());
  if (types.some(t => t === "product" || t.endsWith(":product") || t.endsWith("/product") || t === "productgroup" || t.endsWith("/productgroup")) && (node.name || node.offers || node.sku || node.mpn)) return node;
  for (const key of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement", "about", "subjectOf", "hasVariant"]) {
    const found = findProduct(node[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function extractJsonLd(html) {
  for (const match of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let source = match[1].trim().replace(/^<!--|-->$/g, "").trim();
    try {
      const parsed = JSON.parse(source);
      const product = findProduct(parsed);
      if (product) return product;
    } catch {
      // Continue: many shops publish several independent JSON-LD blocks.
    }
  }
  return null;
}

function firstOffer(offers) {
  const list = asArray(offers);
  return list.find(item => item && typeof item === "object") || {};
}

function priceFromOffer(offer) {
  const direct = parsePrice(offer.price ?? offer.lowPrice ?? offer.highPrice);
  if (direct) return direct;
  for (const spec of asArray(offer.priceSpecification)) {
    const price = parsePrice(spec?.price ?? spec?.minPrice);
    if (price) return price;
  }
  return null;
}

function imageValue(value) {
  const first = asArray(value)[0];
  if (typeof first === "string") return first;
  return first?.url || first?.contentUrl || "";
}

export function parseProductHtml(html, pageUrl) {
  const meta = collectMeta(html);
  const product = extractJsonLd(html) || {};
  const offer = firstOffer(product.offers || product.offer);
  const metaPrice = meta["product:price:amount"] || meta["og:price:amount"] || meta["price"] || meta["itemprop:price"];
  const rawPrice = offer.price ?? offer.lowPrice ?? product.price ?? metaPrice ?? "";
  const price = priceFromOffer(offer) || parsePrice(product.price) || parsePrice(metaPrice);
  const title = text(product.name || meta["og:title"] || meta["twitter:title"] || meta["title"] || ((html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ""), 240);
  const description = text(product.description || meta["og:description"] || meta["description"] || meta["twitter:description"] || "", 6000);
  const brand = text(product.brand || "", 120);
  const seller = text(offer.seller || "", 160);
  const currency = text(offer.priceCurrency || product.priceCurrency || meta["product:price:currency"] || meta["og:price:currency"] || (/€/.test(String(rawPrice)) ? "EUR" : ""), 8).toUpperCase();
  const shipping = asArray(offer.shippingDetails)[0] || {};
  const shippingCost = parsePrice(shipping.shippingRate?.value ?? shipping.shippingRate?.price ?? "");
  const availability = text(offer.availability || "", 120).split("/").pop();
  const rating = product.aggregateRating?.ratingValue ? parsePrice(product.aggregateRating.ratingValue) : null;
  const reviewCount = parsePrice(product.aggregateRating?.reviewCount || product.aggregateRating?.ratingCount || "");
  const canonicalTag = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]).find(tag => /\brel\s*=\s*["']canonical["']/i.test(tag));
  const canonical = canonicalTag ? getAttribute(canonicalTag, "href") : "";
  let canonicalUrl = pageUrl;
  if (canonical) {
    try {
      const candidate = new URL(canonical, pageUrl);
      if (identifyStore(candidate.hostname) === identifyStore(new URL(pageUrl).hostname) && candidate.protocol === "https:") canonicalUrl = candidate.href;
    } catch { /* Keep the originally requested, allowlisted product URL. */ }
  }
  const image = imageValue(product.image) || meta["og:image"] || meta["twitter:image"] || "";
  const sku = text(product.gtin13 || product.gtin14 || product.gtin || product.sku || product.mpn || "", 100);

  return {
    title,
    price,
    currency: currency || (/\.it(?:\/|$)/i.test(new URL(pageUrl).hostname) ? "EUR" : ""),
    description,
    brand,
    seller,
    shippingCost,
    availability,
    rating,
    reviewCount,
    sku,
    image,
    canonicalUrl,
  };
}
