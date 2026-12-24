
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const APP_LABEL = "FogLabsDealRadar:v2";
const HORDE_URL = "https://aihorde.net/api";
const DEFAULT_ANON_KEY = "0000000000";
const MAX_FEEDS = 5;
const MAX_ITEMS_PER_FEED = 25;
const MAX_TRACKED_PER_RUN = 20;
const MAX_QUEUE_PER_RUN = 1;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_providers (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL,
    base_url TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1, priority INTEGER NOT NULL DEFAULT 10,
    encrypted_api_key TEXT, updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, store TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE, source TEXT NOT NULL DEFAULT '',
    current_price REAL NOT NULL, old_price REAL, discount_pct REAL,
    last_seen_at TEXT NOT NULL, last_analyzed_price REAL,
    last_notified_price REAL, last_notified_at TEXT, verdict TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS price_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT, product_id TEXT NOT NULL,
    price REAL NOT NULL, recorded_at TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_price_history_product_time ON price_history(product_id, recorded_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_products_seen ON products(last_seen_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ai_jobs (
    id TEXT PRIMARY KEY, product_id TEXT NOT NULL, provider_id TEXT NOT NULL,
    provider_priority INTEGER NOT NULL, job_id TEXT NOT NULL,
    status TEXT NOT NULL, payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_jobs_open_product ON ai_jobs(product_id) WHERE status IN ('waiting','queued')`,
  `CREATE TABLE IF NOT EXISTS login_throttle (
    ip_hash TEXT PRIMARY KEY, failures INTEGER NOT NULL,
    window_start INTEGER NOT NULL, blocked_until INTEGER NOT NULL DEFAULT 0
  )`
];

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const textResponse = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { "content-type": "text/plain; charset=utf-8", ...headers }
});
const isoNow = () => new Date().toISOString();
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || min));

function requireSameOrigin(request) {
  const requestOrigin = new URL(request.url).origin;
  const originHeader = request.headers.get("Origin");
  if (originHeader) {
    try { return new URL(originHeader).origin === requestOrigin; }
    catch { return false; }
  }
  const refererHeader = request.headers.get("Referer");
  if (refererHeader) {
    try { return new URL(refererHeader).origin === requestOrigin; }
    catch { return false; }
  }
  return false;
}

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(String(value)));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function constantTimeStringEqual(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
async function encryptionKey(env) {
  if (!env.APP_ENCRYPTION_KEY || String(env.APP_ENCRYPTION_KEY).length < 32) {
    throw new Error("Configura il secret APP_ENCRYPTION_KEY (almeno 32 caratteri) per cifrare le credenziali salvate in D1.");
  }
  const raw = await crypto.subtle.digest("SHA-256", encoder.encode(`${APP_LABEL}|${env.APP_ENCRYPTION_KEY}`));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptSecret(env, value) {
  if (!value) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(env), encoder.encode(value));
  const combined = new Uint8Array(iv.length + cipher.byteLength);
  combined.set(iv, 0); combined.set(new Uint8Array(cipher), iv.length);
  return b64url(combined);
}
async function decryptSecret(env, value) {
  if (!value) return "";
  const packed = fromB64url(value);
  const iv = packed.slice(0, 12), cipher = packed.slice(12);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await encryptionKey(env), cipher);
  return decoder.decode(clear);
}

async function ensureSchema(db) {
  if (!db) throw new Error("Binding D1 DB non configurato sul Worker.");
  await db.prepare("CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)").run();
  const version = await db.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").first();
  if (version?.value !== "2") {
    for (const statement of SCHEMA) await db.prepare(statement).run();
    await db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', '2')").run();
  }
  await db.prepare(`INSERT OR IGNORE INTO ai_providers
    (id,name,kind,base_url,model,enabled,priority,encrypted_api_key,updated_at)
    VALUES ('aihorde-public','AI Horde · API pubblica','aihorde',?, '',1,1,NULL,?)`)
    .bind(HORDE_URL, isoNow()).run();
}
async function setting(db, key, fallback = "") {
  const row = await db.prepare("SELECT value FROM app_settings WHERE key = ?").bind(key).first();
  return row ? row.value : fallback;
}
async function saveSetting(db, key, value) {
  await db.prepare(`INSERT INTO app_settings(key,value,updated_at) VALUES(?,?,?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`)
    .bind(key, String(value), isoNow()).run();
}
async function getConfig(db, env) {
  const [feeds, keywords, minDiscount, maxDeals, encryptedWebhook] = await Promise.all([
    setting(db, "rss_feeds", "[]"), setting(db, "keywords", "ssd,monitor,smartphone,notebook,cuffie,router"),
    setting(db, "min_discount", "15"), setting(db, "max_deals", "3"), setting(db, "chat_webhook_enc", "")
  ]);
  return {
    feeds: safeJson(feeds, []), keywords, minDiscount: clamp(minDiscount, 0, 99),
    maxDeals: clamp(maxDeals, 1, 8), chatWebhook: encryptedWebhook ? await decryptSecret(env, encryptedWebhook) : ""
  };
}
function safeJson(value, fallback) { try { return JSON.parse(value); } catch { return fallback; } }
function cleanHtml(value = "") {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, " ").trim();
}
function xmlTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
  return block.match(re)?.[1]?.trim() || "";
}
function xmlLink(block) {
  const text = xmlTag(block, "link");
  if (text) return cleanHtml(text);
  const href = block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?\s*>/i)?.[1];
  return href || "";
}
function parseMoney(raw) {
  if (raw == null) return null;
  let value = String(raw).replace(/\u00a0/g, " ").replace(/EUR|€/gi, "").replace(/\s/g, "").replace(/[^0-9.,-]/g, "");
  if (!value || !/\d/.test(value)) return null;
  const comma = value.lastIndexOf(",");
  const dot = value.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    value = comma > dot ? value.replace(/\./g, "").replace(",", ".") : value.replace(/,/g, "");
  } else if (comma >= 0) {
    value = /,\d{3}$/.test(value) ? value.replace(/,/g, "") : value.replace(",", ".");
  } else if (dot >= 0 && /\.\d{3}$/.test(value)) {
    value = value.replace(/\./g, "");
  }
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number * 100) / 100 : null;
}
function currencyMatches(text) {
  const regex = /(?:€\s*)?((?:\d{1,3}(?:[.\s]\d{3})+|\d+)(?:[,.]\d{1,2})?)\s*(?:€|EUR)/gi;
  return [...String(text).matchAll(regex)].map(match => ({
    value: parseMoney(match[1]), index: match.index || 0, raw: match[0]
  })).filter(item => item.value !== null);
}
function taggedPrice(block, tags) {
  for (const tag of tags) {
    const raw = xmlTag(block, tag);
    if (raw) {
      const value = parseMoney(cleanHtml(raw));
      if (value !== null) return value;
    }
  }
  return null;
}
function extractPriceInfo(block, title, description) {
  // Prima prova i campi strutturati dei feed (es. Google Merchant RSS).
  const sale = taggedPrice(block, ["g:sale_price", "sale_price", "salePrice", "current_price"]);
  const regular = taggedPrice(block, ["g:price", "price", "regular_price", "list_price", "old_price"]);
  if (sale !== null) {
    return { currentPrice: sale, oldPrice: regular !== null && regular > sale ? regular : null };
  }
  const currentTag = taggedPrice(block, ["current_price", "price"]);
  const oldTag = taggedPrice(block, ["old_price", "regular_price", "list_price"]);
  if (currentTag !== null) {
    return { currentPrice: currentTag, oldPrice: oldTag !== null && oldTag > currentTag ? oldTag : null };
  }

  const text = `${title} ${description}`;
  const matches = currencyMatches(text);
  if (!matches.length) return { currentPrice: null, oldPrice: null };
  if (matches.length === 1) return { currentPrice: matches[0].value, oldPrice: null };

  const first = matches[0];
  const last = matches[matches.length - 1];
  const beforeFirst = text.slice(Math.max(0, first.index - 48), first.index).toLowerCase();
  const between = text.slice(first.index + first.raw.length, last.index).toLowerCase();
  const beforeLast = text.slice(Math.max(0, last.index - 48), last.index).toLowerCase();
  const oldLabel = /(?:prima|precedentemente|invece\s+di|era|was|old(?:\s+price)?|prezzo\s+originale|listino|regular(?:\s+price)?|da)\s*[:=]?\s*$/i;
  const currentLabel = /(?:ora|adesso|oggi|now|prezzo\s+attuale|attuale|scontato\s+a|current(?:\s+price)?|deal\s+price|a)\s*[:=]?\s*$/i;
  const arrow = /(?:→|⇒|->|=>|\bto\b|\ba\s+)\s*$/i.test(between);
  if (oldLabel.test(beforeFirst) && (currentLabel.test(beforeLast) || arrow) && last.value < first.value) {
    return { currentPrice: last.value, oldPrice: first.value };
  }
  // Formato comune nei feed: "99,90 € (invece di 129,90 €)" o "99,90 € (listino 129,90 €)".
  if (!oldLabel.test(beforeFirst) && oldLabel.test(beforeLast) && first.value < last.value) {
    return { currentPrice: first.value, oldPrice: last.value };
  }
  if (currentLabel.test(beforeFirst) && oldLabel.test(beforeLast) && first.value < last.value) {
    return { currentPrice: first.value, oldPrice: last.value };
  }
  // In assenza di etichette affidabili scegliamo un prezzo corrente ma NON inventiamo il prezzo precedente.
  return { currentPrice: last.value, oldPrice: null };
}
function hostName(url) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const known = ["amazon", "ebay", "aliexpress", "mediaworld", "unieuro", "idealo", "pepper", "dealabs"];
    const match = known.find(name => host === `${name}.it` || host.startsWith(`${name}.`));
    return match || host;
  } catch { return "Negozio"; }
}
function parseFeed(xml, feedUrl) {
  const blocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map(x => x[0]);
  const entries = blocks.length ? blocks : [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map(x => x[0]);
  return entries.slice(0, MAX_ITEMS_PER_FEED).map(block => {
    const title = cleanHtml(xmlTag(block, "title"));
    const url = xmlLink(block);
    const description = cleanHtml(xmlTag(block, "description") || xmlTag(block, "summary") || xmlTag(block, "content:encoded") || xmlTag(block, "content")).slice(0, 1200);
    if (!title || !url || !/^https:\/\//i.test(url)) return null;
    const prices = extractPriceInfo(block, title, description);
    const currentPrice = prices.currentPrice;
    const oldPrice = prices.oldPrice;
    const discountPercentage = currentPrice && oldPrice && oldPrice > currentPrice
      ? Math.round((1 - currentPrice / oldPrice) * 100) : null;
    return { title: title.slice(0, 240), description, url, store: hostName(url), currentPrice, oldPrice,
      discountPercentage, source: feedUrl, timestamp: isoNow() };
  }).filter(Boolean);
}
async function fetchDealsDetailed(feeds) {
  const list = [...new Set(feeds.filter(x => typeof x === "string" && /^https:\/\//i.test(x)))].slice(0, MAX_FEEDS);
  const settled = await Promise.allSettled(list.map(async url => {
    const response = await fetch(url, {
      headers: { "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.2", "User-Agent": "FogLabs-DealRadar/2.1" },
      signal: AbortSignal.timeout(10000), redirect: "follow"
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const xml = (await response.text()).slice(0, 350_000);
    if (!/<(?:rss|feed|rdf:RDF)\b/i.test(xml)) throw new Error("La risposta non sembra un feed RSS/Atom XML.");
    const items = parseFeed(xml, url);
    return { url, host: new URL(url).hostname, ok: true, httpStatus: response.status, items: items.length, priced: items.filter(x => x.currentPrice !== null).length, results: items };
  }));
  const reports = [];
  const items = [];
  settled.forEach((result, index) => {
    if (result.status === "fulfilled") {
      reports.push({ host: result.value.host, ok: true, httpStatus: result.value.httpStatus, items: result.value.items, priced: result.value.priced });
      items.push(...result.value.results);
    } else {
      const url = list[index];
      let host = "feed";
      try { host = new URL(url).hostname; } catch {}
      reports.push({ host, ok: false, items: 0, priced: 0, error: String(result.reason?.message || result.reason).slice(0, 180) });
    }
  });
  const deduped = [...new Map(items.map(item => [item.url.split("?")[0], item])).values()];
  return { items: deduped, sources: reports };
}
async function fetchDeals(feeds) {
  return (await fetchDealsDetailed(feeds)).items.filter(item => item.currentPrice !== null);
}
function keywordsMatch(title, keywords) {
  const terms = String(keywords || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  return !terms.length || terms.some(term => title.toLowerCase().includes(term));
}
async function productId(url) { return sha256(url.split("?")[0].replace(/\/$/, "")); }
async function storeObservation(db, deal) {
  const id = await productId(deal.url);
  const old = await db.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
  await db.prepare(`INSERT INTO products(id,title,store,url,source,current_price,old_price,discount_pct,last_seen_at,last_analyzed_price,last_notified_price,last_notified_at,verdict)
    VALUES(?,?,?,?,?,?,?,?,?,NULL,NULL,NULL,'')
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,store=excluded.store,source=excluded.source,current_price=excluded.current_price,
    old_price=excluded.old_price,discount_pct=excluded.discount_pct,last_seen_at=excluded.last_seen_at`)
    .bind(id, deal.title, deal.store, deal.url, deal.source, deal.currentPrice, deal.oldPrice, deal.discountPercentage, deal.timestamp).run();
  const last = await db.prepare("SELECT price FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 1").bind(id).first();
  if (!last || Number(last.price) !== Number(deal.currentPrice)) {
    await db.prepare("INSERT INTO price_history(product_id,price,recorded_at) VALUES(?,?,?)").bind(id, deal.currentPrice, deal.timestamp).run();
  }
  const historyRows = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(id).all();
  return { id, old, history: (historyRows.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at })) };
}
async function listProviders(db, env, includeSecrets = false) {
  const rows = await db.prepare("SELECT * FROM ai_providers ORDER BY priority ASC, updated_at ASC").all();
  const providers = [];
  for (const row of rows.results || []) {
    providers.push({
      id: row.id, name: row.name, kind: row.kind, kindLabel: ({ aihorde: "AI Horde", cloudflare_ai: "Cloudflare Workers AI", openai_compatible: "API compatibile OpenAI" })[row.kind] || row.kind,
      baseUrl: row.base_url, model: row.model, enabled: !!row.enabled, priority: row.priority,
      hasApiKey: !!row.encrypted_api_key,
      apiKey: includeSecrets && row.encrypted_api_key ? await decryptSecret(env, row.encrypted_api_key) : "",
      encrypted_api_key: row.encrypted_api_key
    });
  }
  return providers;
}
function buildPrompt(deal, history) {
  const trail = history.slice(-12).map(x => `${String(x.timestamp).slice(0, 10)}: €${x.price}`).join("; ") || "nessuno storico precedente";
  return `Valuta questa offerta e-commerce in italiano, in massimo 55 parole. Non inventare dati e non dichiarare un minimo storico se non dimostrato. Distingui prezzo precedente del feed e storico realmente osservato.\nProdotto: ${deal.title}\nNegozio: ${deal.store}\nPrezzo attuale: €${deal.currentPrice}\nPrezzo precedente dichiarato: ${deal.oldPrice ?? "non disponibile"}\nSconto dichiarato: ${deal.discountPercentage ?? "non verificabile"}%\nStorico osservato: ${trail}\nConcludi con una valutazione prudente e invita a verificare spedizione e prezzo finale.`;
}
async function runSyncProvider(env, provider, prompt) {
  if (provider.kind === "cloudflare_ai") {
    if (!env.AI) throw new Error("Binding AI non presente sul Worker.");
    if (!provider.model) throw new Error("Imposta un modello Cloudflare Workers AI.");
    const result = await env.AI.run(provider.model, { messages: [{ role: "user", content: prompt }], max_tokens: 140, temperature: 0.25 });
    const out = result?.response || result?.result || result?.text || "";
    if (!String(out).trim()) throw new Error("Workers AI non ha restituito testo.");
    return String(out).trim().slice(0, 900);
  }
  if (provider.kind === "openai_compatible") {
    if (!provider.baseUrl || !provider.model) throw new Error("URL e modello sono obbligatori.");
    const base = provider.baseUrl.replace(/\/+$/, "");
    const endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
    const headers = { "content-type": "application/json" };
    const key = provider.apiKey || "";
    if (key) headers.authorization = `Bearer ${key}`;
    const response = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify({ model: provider.model, messages: [{ role: "user", content: prompt }], max_tokens: 140, temperature: 0.25 }), signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`API ${response.status}`);
    const data = await response.json();
    const out = data?.choices?.[0]?.message?.content;
    if (!out) throw new Error("Risposta chat completions vuota.");
    return String(out).trim().slice(0, 900);
  }
  throw new Error("Provider non sincrono.");
}
async function submitHorde(env, provider, prompt) {
  const apiKey = provider.apiKey || DEFAULT_ANON_KEY;
  const body = { prompt, params: { n: 1, max_length: 180, temperature: 0.35, top_p: 0.9 }, trusted_workers: false, allow_downgrade: true };
  if (provider.model) body.models = [provider.model];
  const response = await fetch(`${HORDE_URL}/v2/generate/text/async`, {
    method: "POST", headers: { "content-type": "application/json", apikey: apiKey, "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error(`AI Horde ${response.status}`);
  const data = await response.json();
  if (!data.id) throw new Error("AI Horde non ha restituito un job ID.");
  return data.id;
}
async function pollHorde(env, provider, jobId) {
  const response = await fetch(`${HORDE_URL}/v2/generate/text/status/${encodeURIComponent(jobId)}`, {
    headers: { "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" },
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(`AI Horde status ${response.status}`);
  return response.json();
}
function safeVerdict(deal, history) {
  const lowest = history.length ? Math.min(...history.map(x => Number(x.price))) : deal.currentPrice;
  const isLow = deal.currentPrice <= lowest;
  return isLow
    ? "Il prezzo coincide con il minimo tra i rilevamenti raccolti finora. È un segnale interessante, ma lo storico è limitato ai dati osservati dal radar. Controlla spedizione e prezzo finale."
    : "Lo sconto è dichiarato dal feed, ma i rilevamenti disponibili non dimostrano un minimo storico. Confronta il prezzo finale e le spese di spedizione prima di valutarne la convenienza.";
}
function chartUrl(history) {
  const points = history.slice(-16);
  const config = { type: "line", data: { labels: points.map(x => String(x.timestamp).slice(0, 10)), datasets: [{ label: "Prezzo EUR", data: points.map(x => x.price), borderColor: "#466c4e", fill: false, tension: 0.2 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: false } } } };
  return `https://quickchart.io/chart?width=750&height=300&format=png&c=${encodeURIComponent(JSON.stringify(config))}`;
}
function escapeChat(s) { return String(s ?? "").replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }
async function sendChat(webhook, deal, history, verdict) {
  if (!webhook) return false;
  const body = { cardsV2: [{ cardId: "foglabs-deal", card: {
    header: { title: `Nuova offerta · ${deal.store}`, subtitle: deal.discountPercentage == null ? "Prezzo rilevato" : `Sconto dichiarato -${deal.discountPercentage}%` },
    sections: [{ widgets: [
      { textParagraph: { text: `<b>${escapeChat(deal.title)}</b>` } },
      { decoratedText: { topLabel: "Prezzo attuale", text: `<b>${new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(deal.currentPrice)}</b>` } },
      { decoratedText: { topLabel: "Prezzo precedente dal feed", text: deal.oldPrice == null ? "Non indicato" : new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(deal.oldPrice) } },
      { textParagraph: { text: `<b>Analisi IA</b><br>${escapeChat(verdict)}` } },
      { image: { imageUrl: chartUrl(history), altText: "Storico prezzi rilevati da FogLabs" } },
      { buttonList: { buttons: [{ text: "Vai all'offerta", onClick: { openLink: { url: deal.url } } }] } }
    ] }]
  } }] };
  const response = await fetch(webhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Google Chat webhook ${response.status}`);
  return true;
}
async function finishAnalysis(env, db, payload, verdict) {
  const deal = payload.deal;
  await db.prepare("UPDATE products SET last_analyzed_price=?, verdict=? WHERE id=?").bind(deal.currentPrice, verdict, deal.id).run();
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) return { sent: false, reason: "webhook_not_configured" };
  try {
    const historyRows = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(deal.id).all();
    const history = (historyRows.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at }));
    await sendChat(cfg.chatWebhook, { ...deal, currentPrice: Number(deal.currentPrice) }, history, verdict);
    await db.prepare("UPDATE products SET last_notified_price=?, last_notified_at=? WHERE id=?").bind(deal.currentPrice, isoNow(), deal.id).run();
    return { sent: true };
  } catch (error) {
    console.warn("Notifica Google Chat non inviata:", error);
    return { sent: false, reason: "webhook_error" };
  }
}
async function providerForId(db, env, id) {
  const rows = await listProviders(db, env, true);
  return rows.find(p => p.id === id) || null;
}

async function testProviderConnection(env, db, id) {
  const provider = await providerForId(db, env, id);
  if (!provider) throw new Error("Provider non trovato.");
  if (!provider.enabled) throw new Error("Attiva lo slot prima di testarlo.");
  if (provider.kind === "aihorde") {
    const response = await fetch(`${HORDE_URL}/v2/status/models?type=text`, { headers: { "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`AI Horde risponde con HTTP ${response.status}.`);
    const models = await response.json();
    const ready = Array.isArray(models) ? models.filter(x => Number(x.count) > 0).length : 0;
    return { ok: true, message: `API Horde raggiungibile. Modelli testuali con worker online: ${ready}. La generazione anonima può comunque restare in coda.` };
  }
  const result = await runSyncProvider(env, provider, "Rispondi esclusivamente con: OK");
  return { ok: true, message: `Connessione riuscita. Risposta: ${String(result).slice(0, 120)}` };
}
async function testGoogleChat(env, db) {
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) throw new Error("Configura prima il webhook Google Chat.");
  const payload = { cardsV2: [{ cardId: "foglabs-test", card: {
    header: { title: "FogLabs Deal Radar", subtitle: "Test di connessione" },
    sections: [{ widgets: [
      { textParagraph: { text: "<b>Connessione completata.</b><br>Il webhook Google Chat è configurato correttamente." } },
      { decoratedText: { topLabel: "Stato", text: "ONLINE" } }
    ] }]
  } }] };
  const response = await fetch(cfg.chatWebhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Google Chat ha risposto con HTTP ${response.status}.`);
  return { ok: true, message: "Messaggio di test inviato allo spazio Google Chat." };
}

async function evaluateDeal(env, db, deal, history, allProviders, allowHorde = true) {
  const payload = { deal, history };
  const prompt = buildPrompt(deal, history);
  for (const provider of allProviders.filter(p => p.enabled).sort((a,b) => a.priority-b.priority)) {
    try {
      if (provider.kind === "aihorde") {
        if (!allowHorde) continue;
        const jobId = await submitHorde(env, provider, prompt);
        const id = crypto.randomUUID();
        await db.prepare(`INSERT INTO ai_jobs(id,product_id,provider_id,provider_priority,job_id,status,payload_json,created_at,updated_at)
          VALUES(?,?,?,?,?,'waiting',?,?,?)`).bind(id, deal.id, provider.id, provider.priority, jobId, JSON.stringify(payload), isoNow(), isoNow()).run();
        return { queued: true };
      }
      const verdict = await runSyncProvider(env, provider, prompt);
      return { ...(await finishAnalysis(env, db, payload, verdict)), queued: false };
    } catch (error) {
      console.warn(`Provider ${provider.name} non disponibile:`, String(error));
    }
  }
  return { ...(await finishAnalysis(env, db, payload, safeVerdict(deal, history))), queued: false, fallback: true };
}
async function pollJobs(env, db, providers) {
  const rows = await db.prepare("SELECT * FROM ai_jobs WHERE status='waiting' ORDER BY created_at ASC LIMIT ?").bind(MAX_QUEUE_PER_RUN).all();
  let completed = 0, waiting = 0, failed = 0, sent = 0;
  for (const row of rows.results || []) {
    const provider = await providerForId(db, env, row.provider_id);
    const payload = safeJson(row.payload_json, null);
    if (!provider || !payload) {
      await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run(); failed++; continue;
    }
    try {
      const status = await pollHorde(env, provider, row.job_id);
      if (status.done && status.generations?.[0]?.text) {
        const result = await finishAnalysis(env, db, payload, String(status.generations[0].text).trim().slice(0, 900));
        await db.prepare("UPDATE ai_jobs SET status='done',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        completed++; if (result.sent) sent++; continue;
      }
      const age = Date.now() - new Date(row.created_at).getTime();
      if (status.faulted || age > 12 * 60 * 1000) {
        const fallbacks = providers.filter(p => p.enabled && p.id !== row.provider_id && p.kind !== "aihorde").sort((a,b)=>a.priority-b.priority);
        let verdict = "";
        for (const fallback of fallbacks) {
          try { verdict = await runSyncProvider(env, fallback, buildPrompt(payload.deal, payload.history)); break; }
          catch (error) { console.warn(`Fallback ${fallback.name}:`, String(error)); }
        }
        const result = await finishAnalysis(env, db, payload, verdict || safeVerdict(payload.deal, payload.history));
        await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        failed++; if (result.sent) sent++;
      } else waiting++;
    } catch (error) {
      const age = Date.now() - new Date(row.created_at).getTime();
      if (age > 12 * 60 * 1000) {
        const result = await finishAnalysis(env, db, payload, safeVerdict(payload.deal, payload.history));
        await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        failed++; if (result.sent) sent++;
      } else waiting++;
      console.warn("Polling AI Horde:", String(error));
    }
  }
  return { completed, waiting, failed, sent };
}
async function retryUnsent(db, env, limit = 4) {
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) return 0;
  const rows = await db.prepare(`SELECT * FROM products WHERE verdict<>'' AND last_analyzed_price=current_price
    AND (last_notified_price IS NULL OR last_notified_price>current_price) ORDER BY last_seen_at DESC LIMIT ?`).bind(limit).all();
  let sent = 0;
  for (const row of rows.results || []) {
    try {
      const h = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(row.id).all();
      const history = (h.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at }));
      const deal = { id: row.id, title: row.title, store: row.store, url: row.url, currentPrice: row.current_price, oldPrice: row.old_price, discountPercentage: row.discount_pct };
      await sendChat(cfg.chatWebhook, deal, history, row.verdict);
      await db.prepare("UPDATE products SET last_notified_price=current_price,last_notified_at=? WHERE id=?").bind(isoNow(), row.id).run(); sent++;
    } catch (error) { console.warn("Retry Chat:", String(error)); }
  }
  return sent;
}
async function sourceSearchApi(request, env, db) {
  const body = await request.json().catch(() => ({}));
  const query = String(body.query || "").trim().slice(0, 120);
  if (query.length < 2) return json({ error: "Inserisci almeno 2 caratteri per cercare nelle fonti." }, 400);
  const cfg = await getConfig(db, env);
  if (!cfg.feeds.length) return json({ ok: true, query, results: [], total: 0, saved: 0, sources: [], message: "Nessun feed configurato. Aggiungi almeno un URL RSS/Atom nella sezione Fonti & Chat." });

  const lastSearch = Number(await setting(db, "source_search_last_ms", "0"));
  const now = Date.now();
  if (lastSearch && now - lastSearch < 8000) {
    return json({ error: "Attendi qualche secondo prima di ripetere la ricerca nelle fonti.", retryAfter: Math.ceil((8000 - (now - lastSearch)) / 1000) }, 429);
  }
  await saveSetting(db, "source_search_last_ms", String(now));

  const fetched = await fetchDealsDetailed(cfg.feeds);
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = fetched.items.filter(item => {
    const haystack = `${item.title} ${item.description || ""} ${item.store}`.toLowerCase();
    return tokens.every(token => haystack.includes(token));
  }).slice(0, 40);

  let saved = 0;
  const results = [];
  for (const item of matches) {
    let history = [];
    let id = null;
    if (item.currentPrice !== null) {
      try {
        const stored = await storeObservation(db, item);
        history = stored.history;
        id = stored.id;
        saved++;
      } catch (error) { console.warn("Search result persistence:", String(error)); }
    }
    results.push({ ...item, id, history, lastSeenAt: item.timestamp });
  }
  return json({ ok: true, query, results, total: results.length, saved, sources: fetched.sources,
    priced: results.filter(item => item.currentPrice !== null).length,
    message: results.length ? "Ricerca completata sulle fonti configurate." : "Nessuna corrispondenza nei feed configurati." });
}
async function checkFeedsApi(env, db) {
  const cfg = await getConfig(db, env);
  if (!cfg.feeds.length) return json({ ok: true, totalFeeds: 0, sources: [], message: "Nessun feed configurato." });
  const fetched = await fetchDealsDetailed(cfg.feeds);
  return json({ ok: true, totalFeeds: fetched.sources.length, totalItems: fetched.items.length,
    pricedItems: fetched.items.filter(item => item.currentPrice !== null).length,
    sources: fetched.sources });
}

async function scan(env) {
  const db = env.DB;
  await ensureSchema(db);
  const cfg = await getConfig(db, env);
  const providers = await listProviders(db, env, true);
  const jobReport = await pollJobs(env, db, providers);
  const sourceFetch = await fetchDealsDetailed(cfg.feeds);
  const found = sourceFetch.items.filter(item => item.currentPrice !== null);
  const trackable = found.filter(d => keywordsMatch(d.title, cfg.keywords)).slice(0, MAX_TRACKED_PER_RUN);
  const tracked = [];
  let errors = 0;
  for (const item of trackable) {
    try {
      const stored = await storeObservation(db, item);
      tracked.push({ deal: { ...item, id: stored.id }, stored });
    } catch (error) { errors++; console.warn("Storico prodotto non aggiornato:", String(error)); }
  }
  const candidates = tracked.filter(x => x.deal.discountPercentage !== null && x.deal.discountPercentage >= cfg.minDiscount);
  let queued = 0, analyzed = 0, sent = jobReport.sent, skipped = 0, hordeSubmitted = 0;
  const openHordeJob = await db.prepare("SELECT COUNT(*) AS n FROM ai_jobs WHERE status='waiting'").first();
  const canSubmitHorde = Number(openHordeJob?.n || 0) < 1;
  let hordeOpportunityUsed = false;
  for (const candidate of candidates.slice(0, cfg.maxDeals)) {
    try {
      const deal = candidate.deal;
      const stored = candidate.stored;
      const existing = stored.old;
      if (existing?.last_analyzed_price != null && Number(existing.last_analyzed_price) === Number(deal.currentPrice)) { skipped++; continue; }
      if (existing?.last_notified_price != null && Number(deal.currentPrice) >= Number(existing.last_notified_price)) { skipped++; continue; }
      const pending = await db.prepare("SELECT id FROM ai_jobs WHERE product_id=? AND status IN ('waiting','queued') LIMIT 1").bind(deal.id).first();
      if (pending) { skipped++; continue; }
      const hasSyncFallback = providers.some(p => p.enabled && p.kind !== "aihorde");
      if (!canSubmitHorde && !hasSyncFallback && providers.some(p => p.enabled && p.kind === "aihorde")) { skipped++; continue; }
      const result = await evaluateDeal(env, db, deal, stored.history, providers, canSubmitHorde && !hordeOpportunityUsed && hordeSubmitted < MAX_QUEUE_PER_RUN);
      hordeOpportunityUsed = true;
      if (result.queued) { queued++; hordeSubmitted++; }
      else { analyzed++; if (result.sent) sent++; }
    } catch (error) { errors++; console.error("Deal processing error", error); }
  }
  sent += await retryUnsent(db, env, 3);
  const report = { ok: true, scanned: sourceFetch.items.length, priced: found.length, tracked: tracked.length, qualified: candidates.length, queued, analyzed, sent, skipped, errors, pending: jobReport.waiting, sources: sourceFetch.sources, timestamp: isoNow() };
  await saveSetting(db, "last_run", JSON.stringify(report));
  return report;
}
async function getStatus(db) { return safeJson(await setting(db, "last_run", "null"), null); }

async function manualScanCooldown(db) {
  const key = "manual_scan_last_ms";
  const now = Date.now();
  const previous = Number(await setting(db, key, "0"));
  if (previous && now - previous < 45_000) {
    return { allowed: false, retryAfter: Math.ceil((45_000 - (now - previous)) / 1000) };
  }
  await saveSetting(db, key, String(now));
  return { allowed: true, retryAfter: 0 };
}


function validateHttpsUrl(value, label) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${label}: URL non valido.`); }
  if (url.protocol !== "https:" || url.username || url.password) throw new Error(`${label}: è richiesto un URL HTTPS senza credenziali incorporate.`);
  return url.toString().replace(/\/$/, "");
}
async function providersApi(request, env, db) {
  if (request.method === "GET") {
    const providers = await listProviders(db, env, false);
    return json({ providers: providers.map(({ encrypted_api_key, apiKey, ...p }) => p) });
  }
  if (request.method === "POST") {
    const body = await request.json();
    let kind = body.kind;
    if (!["aihorde", "cloudflare_ai", "openai_compatible"].includes(kind)) return json({ error: "Tipo provider non supportato." }, 400);
    const id = body.id || crypto.randomUUID();
    if (id === "aihorde-public") kind = "aihorde";
    const name = String(body.name || "").trim().slice(0, 60);
    const model = String(body.model || "").trim().slice(0, 180);
    const enabled = body.enabled ? 1 : 0;
    const priority = clamp(body.priority, 1, 99);
    if (!name) return json({ error: "Inserisci un nome per lo slot." }, 400);
    if (kind === "cloudflare_ai" && enabled && !model) return json({ error: "Inserisci il model ID di Workers AI." }, 400);
    let baseUrl = "";
    if (kind === "aihorde") baseUrl = HORDE_URL;
    if (kind === "openai_compatible") {
      if (!body.baseUrl) return json({ error: "Inserisci l'URL base HTTPS del provider." }, 400);
      try { baseUrl = validateHttpsUrl(String(body.baseUrl).trim(), "URL API"); }
      catch (error) { return json({ error: error.message }, 400); }
    }
    const previous = await db.prepare("SELECT encrypted_api_key FROM ai_providers WHERE id=?").bind(id).first();
    let encryptedKey = previous?.encrypted_api_key || null;
    if (String(body.apiKey || "").trim()) encryptedKey = await encryptSecret(env, String(body.apiKey).trim());
    await db.prepare(`INSERT INTO ai_providers(id,name,kind,base_url,model,enabled,priority,encrypted_api_key,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,kind=excluded.kind,base_url=excluded.base_url,
      model=excluded.model,enabled=excluded.enabled,priority=excluded.priority,encrypted_api_key=excluded.encrypted_api_key,updated_at=excluded.updated_at`)
      .bind(id, name, kind, baseUrl, model, enabled, priority, encryptedKey, isoNow()).run();
    return json({ ok: true, id });
  }
  return json({ error: "Metodo non consentito." }, 405);
}
async function settingsApi(request, env, db) {
  if (request.method === "GET") {
    const cfg = await getConfig(db, env);
    const encryptedWebhook = await setting(db, "chat_webhook_enc", "");
    return json({ feeds: cfg.feeds, keywords: cfg.keywords, minDiscount: cfg.minDiscount, maxDeals: cfg.maxDeals, chatWebhookConfigured: !!encryptedWebhook });
  }
  if (request.method === "POST") {
    const body = await request.json();
    const feeds = String(body.feeds || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (feeds.length > MAX_FEEDS) return json({ error: `Puoi configurare al massimo ${MAX_FEEDS} feed.` }, 400);
    let normalized;
    try { normalized = feeds.map(x => validateHttpsUrl(x, "Feed RSS")); }
    catch (error) { return json({ error: error.message }, 400); }
    const keywords = String(body.keywords || "").slice(0, 500);
    const minDiscount = clamp(body.minDiscount, 0, 99);
    const maxDeals = clamp(body.maxDeals, 1, 8);
    await Promise.all([
      saveSetting(db, "rss_feeds", JSON.stringify([...new Set(normalized)])),
      saveSetting(db, "keywords", keywords), saveSetting(db, "min_discount", String(minDiscount)),
      saveSetting(db, "max_deals", String(maxDeals))
    ]);
    if (body.clearWebhook) await saveSetting(db, "chat_webhook_enc", "");
    else if (String(body.chatWebhook || "").trim()) {
      let url;
      try { url = new URL(String(body.chatWebhook).trim()); }
      catch { return json({ error: "URL webhook Google Chat non valido." }, 400); }
      if (url.protocol !== "https:" || url.hostname !== "chat.googleapis.com") return json({ error: "Inserisci un webhook Google Chat HTTPS valido su chat.googleapis.com." }, 400);
      await saveSetting(db, "chat_webhook_enc", await encryptSecret(env, url.toString()));
    }
    return json({ ok: true });
  }
  return json({ error: "Metodo non consentito." }, 405);
}
async function dealsApi(db) {
  const rows = await db.prepare("SELECT * FROM products ORDER BY last_seen_at DESC LIMIT 100").all();
  const deals = [];
  for (const row of rows.results || []) {
    const h = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(row.id).all();
    deals.push({ id: row.id, title: row.title, store: row.store, url: row.url, currentPrice: row.current_price,
      oldPrice: row.old_price, discountPercentage: row.discount_pct, verdict: row.verdict,
      lastSeenAt: row.last_seen_at, history: (h.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at })) });
  }
  const count = await db.prepare("SELECT COUNT(*) AS n FROM products").first();
  return json({ deals, stats: { products: count?.n || 0 } });
}

async function route(request, env, pathnameOverride = null) {
  const url = new URL(request.url);
  if (pathnameOverride) url.pathname = pathnameOverride;
  if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
  if (!url.pathname.startsWith("/api/")) return textResponse("Not found", 404);
  let db;
  try { db = env.DB; await ensureSchema(db); }
  catch (error) { return json({ error: `D1 non pronto: ${error.message}` }, 503); }

  if (url.pathname === "/api/health" && request.method === "GET") return json({ ok: true, service: "FogLabs Deal Radar Cloudflare Edition", database: "connected", time: isoNow() });
  // Endpoint riservato al Cron Worker Cloudflare opzionale.
  if (url.pathname === "/api/cron/run" && request.method === "POST") {
    const expected = String(env.CRON_SECRET || "");
    const supplied = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!expected || !await constantTimeStringEqual(supplied, expected)) {
      return json({ error: "Unauthorized" }, 401);
    }
    try { return json(await scan(env)); }
    catch (error) { console.error("Cron endpoint error", error); return json({ error: "Scansione non riuscita." }, 500); }
  }

  // Nessun login interno: le scritture sono limitate a richieste same-origin.
  // Il pannello è condiviso: chiunque possa visitare la pagina può modificarne le impostazioni.
  if (request.method !== "GET" && request.method !== "HEAD" && !requireSameOrigin(request)) {
    return json({ error: "Origine non valida." }, 403);
  }

  if (url.pathname === "/api/providers") return providersApi(request, env, db);
  if (url.pathname === "/api/providers/test" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    try { return json(await testProviderConnection(env, db, String(body.id || ""))); }
    catch (error) { return json({ error: error.message }, 400); }
  }
  if (url.pathname === "/api/chat/test" && request.method === "POST") {
    try { return json(await testGoogleChat(env, db)); }
    catch (error) { return json({ error: error.message }, 400); }
  }
  if (url.pathname.startsWith("/api/providers/") && request.method === "DELETE") {
    const id = decodeURIComponent(url.pathname.split("/").at(-1));
    if (id === "aihorde-public") return json({ error: "Lo slot AI Horde pubblico preconfigurato non può essere eliminato; puoi disattivarlo." }, 400);
    await db.prepare("DELETE FROM ai_providers WHERE id=?").bind(id).run(); return json({ ok: true });
  }
  if (url.pathname === "/api/settings") return settingsApi(request, env, db);
  if (url.pathname === "/api/deals" && request.method === "GET") return dealsApi(db);
  if (url.pathname === "/api/status" && request.method === "GET") return json({ lastRun: await getStatus(db) });
  if (url.pathname === "/api/search" && request.method === "POST") return sourceSearchApi(request, env, db);
  if (url.pathname === "/api/feeds/check" && request.method === "POST") return checkFeedsApi(env, db);
  if (url.pathname === "/api/run-now" && request.method === "POST") {
    const cooldown = await manualScanCooldown(db);
    if (!cooldown.allowed) return json({ error: "Una scansione manuale è già stata avviata di recente.", retryAfter: cooldown.retryAfter }, 429);
    try { return json(await scan(env)); } catch (error) { console.error(error); return json({ error: `Scansione non riuscita: ${error.message}` }, 500); }
  }
  return json({ error: "Endpoint non trovato." }, 404);
}

export default {
  async fetch(request, env) {
    try { return await route(request, env); }
    catch (error) { console.error("Worker error", error); return json({ error: "Errore interno del Worker." }, 500); }
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil((async () => {
      try { await scan(env); }
      catch (error) { console.error("Cron scan error", error); }
    })());
  }
};


/**
 * Cloudflare Pages adapter: only the isolated API namespace is handled here.
 * The dashboard itself is a static asset at /deal-radar/index.html.
 */
export async function handlePagesRequest(request, env) {
  try {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path !== "/api/deal-radar" && !path.startsWith("/api/deal-radar/")) {
      return json({ error: "Endpoint non trovato." }, 404);
    }
    const mappedPath = "/api" + path.slice("/api/deal-radar".length);
    return await route(request, env, mappedPath);
  } catch (error) {
    console.error("Pages Function error", error);
    return json({ error: "Errore interno di FogLabs Deal Radar." }, 500);
  }
}
