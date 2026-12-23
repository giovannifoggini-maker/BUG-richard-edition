import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { identifyStore, isAllowedMarketplaceUrl, parseProductHtml } from '../functions/_shared/parser.js';
import { onRequestGet, onRequestPost } from '../functions/api/inspect.js';

const html = `<!doctype html><html><head>
<title>Test Product — Store</title>
<meta property="og:title" content="Smartphone Alpha 256 GB">
<meta property="og:description" content="Prodotto nuovo. Pagamento solo bonifico fuori piattaforma. Scrivimi su WhatsApp.">
<script type="application/ld+json">
{
  "@context":"https://schema.org",
  "@type":"https://schema.org/Product",
  "name":"Smartphone Alpha 256 GB",
  "brand":{"@type":"Brand","name":"ExampleBrand"},
  "sku":"ABCD-1234",
  "description":"Prodotto nuovo. Pagamento solo bonifico fuori piattaforma. Scrivimi su WhatsApp.",
  "image":["https://images.example.test/product.jpg"],
  "aggregateRating":{"@type":"AggregateRating","ratingValue":"4.6","reviewCount":"125"},
  "offers":{"@type":"Offer","price":"199.90","priceCurrency":"EUR","availability":"https://schema.org/InStock","seller":{"@type":"Organization","name":"Test Seller"},"shippingDetails":{"shippingRate":{"value":"4.99","currency":"EUR"}}}
}
</script></head><body></body></html>`;

assert.equal(identifyStore('www.amazon.it'), 'Amazon');
assert.equal(identifyStore('it.aliexpress.com'), 'AliExpress');
assert.equal(isAllowedMarketplaceUrl('https://www.ebay.it/itm/123'), true);
assert.equal(isAllowedMarketplaceUrl('http://www.ebay.it/itm/123'), false);
assert.equal(isAllowedMarketplaceUrl('https://example.com/product/1'), false);
assert.equal(isAllowedMarketplaceUrl('https://www.ebay.it:8443/itm/123'), false);

const parsed = parseProductHtml(html, 'https://www.ebay.it/itm/123');
assert.equal(parsed.title, 'Smartphone Alpha 256 GB');
assert.equal(parsed.price, 199.9);
assert.equal(parsed.currency, 'EUR');
assert.equal(parsed.brand, 'ExampleBrand');
assert.equal(parsed.seller, 'Test Seller');
assert.equal(parsed.sku, 'ABCD-1234');
assert.equal(parsed.rating, 4.6);
assert.equal(parsed.reviewCount, 125);
assert.equal(parsed.shippingCost, 4.99);
assert.match(parsed.description, /bonifico fuori piattaforma/);

// Frontend regression checks: the user can enter a session-only key and the
// provider search submit handler forwards it without local persistence.
const frontendHtml = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
assert.match(frontendHtml, /id="serpapi-key" type="password"/);
assert.match(frontendHtml, /id="provider-search-form"/);
assert.match(frontendHtml, /JSON\.stringify\(\{query,mode:'shopping',\.\.\.\(apiKey\?\{apiKey\}:\{\}\)\}\)/);
assert.match(frontendHtml, /sessionSerpApiKey/);
assert.doesNotMatch(frontendHtml, /write\([^;]*sessionSerpApiKey/);


const metaOnly = parseProductHtml(
  '<html><head><meta property="og:title" content="Headphones model X"><meta property="og:description" content="Pagamento solo con gift card"><meta property="product:price:amount" content="€ 49,90"><meta property="product:price:currency" content="EUR"></head></html>',
  'https://www.amazon.it/dp/B000000000'
);
assert.equal(metaOnly.title, 'Headphones model X');
assert.equal(metaOnly.price, 49.9);
assert.equal(metaOnly.currency, 'EUR');

const health = await onRequestGet({ request: new Request('https://pricepulse.test/api/inspect') });
assert.equal(health.status, 200);
assert.equal((await health.json()).ok, true);

const unsupported = await onRequestPost({ request: new Request('https://pricepulse.test/api/inspect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
  body: JSON.stringify({ urls: ['https://example.com/product/123'] }),
}) });
assert.equal(unsupported.status, 200);
const unsupportedJson = await unsupported.json();
assert.equal(unsupportedJson.results[0].ok, false);
assert.equal(unsupportedJson.results[0].code, 'unsupported_url');


// Exercise the live function with a local fixture only (no real marketplace network request).
const originalFetch = globalThis.fetch;
globalThis.fetch = async () => new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const liveResponse = await onRequestPost({ request: new Request('https://pricepulse.test/api/inspect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
  body: JSON.stringify({ urls: ['https://www.amazon.it/dp/B000000000'] }),
}) });
const liveJson = await liveResponse.json();
assert.equal(liveJson.results[0].ok, true);
assert.equal(liveJson.results[0].product.price, 199.9);
assert.equal(liveJson.results[0].product.title, 'Smartphone Alpha 256 GB');

globalThis.fetch = async () => new Response('<html><title>Robot Check</title><body>Verify you are human</body></html>', { status: 200, headers: { 'Content-Type': 'text/html' } });
const challengeResponse = await onRequestPost({ request: new Request('https://pricepulse.test/api/inspect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
  body: JSON.stringify({ urls: ['https://www.ebay.it/itm/123'] }),
}) });
const challengeJson = await challengeResponse.json();
assert.equal(challengeJson.results[0].ok, false);
assert.equal(challengeJson.results[0].code, 'bot_challenge');
globalThis.fetch = originalFetch;


const badOrigin = await onRequestPost({ request: new Request('https://pricepulse.test/api/inspect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'not-a-valid-origin' },
  body: JSON.stringify({ urls: ['https://www.amazon.it/dp/B000000000'] }),
}) });
assert.equal(badOrigin.status, 403);

// Redirects to non-marketplace domains are rejected before a second fetch is attempted.
globalThis.fetch = async () => new Response('', { status: 302, headers: { Location: 'https://example.com/redirected' } });
const redirectResponse = await onRequestPost({ request: new Request('https://pricepulse.test/api/inspect', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
  body: JSON.stringify({ urls: ['https://www.amazon.it/dp/B000000000'] }),
}) });
const redirectJson = await redirectResponse.json();
assert.equal(redirectJson.results[0].ok, false);
assert.equal(redirectJson.results[0].code, 'redirect_outside_store');

globalThis.fetch = originalFetch;

console.log('PricePulse parser and function smoke tests: OK');

// Telegram notification API tests use a mocked Telegram response; no real bot token is used.
const { onRequestGet: telegramStatus } = await import('../functions/api/telegram/status.js');
const { createListingProof, verifyListingProof } = await import('../functions/_shared/telegram.js');
const { onRequestPost: telegramNotify } = await import('../functions/api/telegram/notify.js');
const { onRequestPost: telegramTest } = await import('../functions/api/telegram/test.js');
const telegramEnv = {
  TELEGRAM_BOT_TOKEN: '123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghi',
  TELEGRAM_CHAT_ID: '123456789',
};
const statusConfigured = await telegramStatus({ env: telegramEnv });
assert.equal((await statusConfigured.json()).configured, true);
const statusMissing = await telegramStatus({ env: {} });
assert.equal((await statusMissing.json()).configured, false);

// The live reader signs extracted facts only when the Telegram bot secret exists.
globalThis.fetch = async () => new Response(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
const signedInspection = await onRequestPost({
  request: new Request('https://pricepulse.test/api/inspect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
    body: JSON.stringify({ urls: ['https://www.amazon.it/dp/B000000000'] }),
  }),
  env: telegramEnv,
});
const signedInspectionJson = await signedInspection.json();
const signedListing = signedInspectionJson.results[0];
assert.equal(signedListing.ok, true);
assert.equal(typeof signedListing.notificationProof, 'string');
assert.equal(await verifyListingProof(telegramEnv, {
  url: signedListing.finalUrl,
  price: signedListing.product.price,
  title: signedListing.product.title,
  fetchedAt: signedListing.fetchedAt,
}, signedListing.notificationProof), true);
globalThis.fetch = originalFetch;

let telegramPayload = null;
globalThis.fetch = async (url, options = {}) => {
  assert.match(String(url), /api\.telegram\.org\/bot[^/]+\/sendMessage$/);
  telegramPayload = JSON.parse(options.body || '{}');
  return new Response(JSON.stringify({ ok: true, result: { message_id: 321 } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
};
const telegramOffer = {
  title: 'Notebook test reale', price: 399, reference: 699, currency: 'EUR', store: 'Amazon',
  seller: 'Venditore test', url: 'https://www.amazon.it/dp/B000000000', riskScore: 45,
  fetchedAt: '2026-12-03T15:00:00.000Z',
};
telegramOffer.proof = await createListingProof(telegramEnv, {
  url: telegramOffer.url, price: telegramOffer.price, title: telegramOffer.title, fetchedAt: telegramOffer.fetchedAt,
});
const telegramMessage = await telegramNotify({
  request: new Request('https://pricepulse.test/api/telegram/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.10' },
    body: JSON.stringify({
      minDiscount: 35,
      offers: [telegramOffer],
    }),
  }),
  env: telegramEnv,
});
const telegramJson = await telegramMessage.json();
assert.equal(telegramMessage.status, 200);
assert.equal(telegramJson.sent, true);
assert.equal(telegramJson.count, 1);
assert.match(telegramPayload.text, /Notebook test reale/);
assert.match(telegramPayload.text, /Differenza: -42\.9%/);
assert.match(telegramPayload.text, /https:\/\/www\.amazon\.it\/dp\/B000000000/);
assert.equal(telegramPayload.chat_id, '123456789');
assert.equal(telegramPayload.disable_web_page_preview, true);

// A repeated report for the same URL and same price is suppressed across a different request IP.
const duplicateTelegramMessage = await telegramNotify({
  request: new Request('https://pricepulse.test/api/telegram/notify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.11' },
    body: JSON.stringify({
      minDiscount: 35,
      offers: [telegramOffer],
    }),
  }),
  env: telegramEnv,
});
const duplicateTelegramJson = await duplicateTelegramMessage.json();
assert.equal(duplicateTelegramJson.sent, false);
assert.equal(duplicateTelegramJson.count, 0);

const telegramTestMessage = await telegramTest({
  request: new Request('https://pricepulse.test/api/telegram/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://pricepulse.test' },
    body: JSON.stringify({}),
  }),
  env: telegramEnv,
});
assert.equal(telegramTestMessage.status, 200);
assert.equal((await telegramTestMessage.json()).ok, true);

const telegramOriginDenied = await telegramTest({
  request: new Request('https://pricepulse.test/api/telegram/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Origin': 'https://evil.example' },
    body: JSON.stringify({}),
  }),
  env: telegramEnv,
});
assert.equal(telegramOriginDenied.status, 403);

globalThis.fetch = originalFetch;

// Optional integration status reports booleans only; secret values never leave the server.
const { onRequestGet: integrationStatus } = await import('../functions/api/integrations/status.js');
const integrationStatusResponse = await integrationStatus({ env: {
  SERPAPI_API_KEY: 'test-serpapi-secret',
  TELEGRAM_BOT_TOKEN: telegramEnv.TELEGRAM_BOT_TOKEN,
  TELEGRAM_CHAT_ID: telegramEnv.TELEGRAM_CHAT_ID,
  PRICEPULSE_SIGNING_SECRET: 'test-signing-secret',
} });
const integrationStatusJson = await integrationStatusResponse.json();
assert.equal(integrationStatusJson.integrations.serpapi.configured, true);
assert.equal(integrationStatusJson.integrations.aiHorde.configured, true);
assert.equal(integrationStatusJson.integrations.aiHorde.anonymous, true);
assert.equal(integrationStatusJson.integrations.telegram.configured, true);
assert.equal(integrationStatusJson.integrations.webhookBot.configured, false);
assert.equal(JSON.stringify(integrationStatusJson).includes('test-serpapi-secret'), false);

// SerpApi search is server-side; the key is not returned in the normalized response.
const { onRequestPost: serpApiSearch } = await import('../functions/api/providers/serpapi/search.js');
const serpApiEnv = { PRICEPULSE_SIGNING_SECRET: 'provider-signing-test-secret' };
const missingProviderKey = await serpApiSearch({
  request: new Request('https://pricepulse.test/api/providers/serpapi/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ query: 'Sony headphones' }),
  }), env: {},
});
assert.equal(missingProviderKey.status, 503);
assert.match((await missingProviderKey.json()).message, /Inserisci la tua API key/);
let serpRequestUrl = '';
globalThis.fetch = async (url) => {
  serpRequestUrl = String(url);
  return new Response(JSON.stringify({ shopping_results: [
    { product_id: 'same-model-id', title: 'Sony Headphones WH-1000XM5', extracted_price: 199.9, price: '199,90 €', source: 'Amazon.it', product_link: 'https://www.amazon.it/dp/B000000001', snippet: 'Cuffie wireless' },
    { product_id: 'same-model-id', title: 'Sony Headphones WH-1000XM5', extracted_price: 249.9, price: '249,90 €', source: 'eBay.it', product_link: 'https://www.ebay.it/itm/123456789', snippet: 'Cuffie wireless' },
  ] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
// A key entered in the UI is accepted for this request without a Cloudflare Secret.
const serpSearchResponse = await serpApiSearch({
  request: new Request('https://pricepulse.test/api/providers/serpapi/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ query: 'Sony WH-1000XM5', apiKey: 'session-entered-serp-key' }),
  }), env: serpApiEnv,
});
const serpSearchJson = await serpSearchResponse.json();
assert.equal(serpSearchResponse.status, 200);
assert.equal(serpSearchJson.count, 2);
assert.match(serpRequestUrl, /engine=google_shopping/);
assert.match(serpRequestUrl, /api_key=session-entered-serp-key/);
assert.equal(JSON.stringify(serpSearchJson).includes('session-entered-serp-key'), false);
assert.equal(typeof serpSearchJson.results[0].notificationProof, 'string');

// The same SerpApi connector also performs an independent Google organic web search.
let organicSearchCalled = false;
globalThis.fetch = async (url) => {
  const parsedUrl = new URL(String(url));
  organicSearchCalled = parsedUrl.searchParams.get('engine') === 'google';
  return new Response(JSON.stringify({ organic_results: [
    { position: 1, title: 'Prezzo prodotto - Fonte A', link: 'https://shop.example.test/prodotto', snippet: 'Prezzo mostrato nella pagina.', displayed_link: 'shop.example.test' },
    { position: 2, title: 'Recensione prodotto - Fonte B', link: 'https://review.example.test/test', snippet: 'Recensione del prodotto.' },
  ] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const organicResponse = await serpApiSearch({
  request: new Request('https://pricepulse.test/api/providers/serpapi/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ query: 'prezzo prodotto', mode: 'web', apiKey: 'session-entered-serp-key' }),
  }), env: serpApiEnv,
});
const organicJson = await organicResponse.json();
assert.equal(organicResponse.status, 200);
assert.equal(organicSearchCalled, true);
assert.equal(organicJson.mode, 'web');
assert.equal(organicJson.count, 2);
assert.equal(organicJson.results[0].link, 'https://shop.example.test/prodotto');

// AI Horde model discovery uses the public anonymous API key by default.
const { onRequestGet: hordeModels } = await import('../functions/api/providers/aihorde/models.js');
globalThis.fetch = async (url, options = {}) => {
  assert.match(String(url), /oai\.aihorde\.net\/v1\/models/);
  assert.equal(options.headers.Authorization, 'Bearer 0000000000');
  return new Response(JSON.stringify({ data: [
    { id: 'public/model-a', x_horde: { workers: 2, queued: 4 }, top_provider: { max_completion_tokens: 512 }, context_length: 4096 },
    { id: 'offline/model', x_horde: { workers: 0, queued: 0 }, top_provider: { max_completion_tokens: 512 }, context_length: 4096 },
  ] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const hordeModelsResponse = await hordeModels({ request: new Request('https://pricepulse.test/api/providers/aihorde/models'), env: {} });
const hordeModelsJson = await hordeModelsResponse.json();
assert.equal(hordeModelsResponse.status, 200);
assert.equal(hordeModelsJson.anonymous, true);
assert.equal(hordeModelsJson.count, 1);
assert.equal(hordeModelsJson.models[0].id, 'public/model-a');

// AI Horde chat sends a bounded prompt to the public OpenAI-compatible front.
const { onRequestPost: hordeChat } = await import('../functions/api/providers/aihorde/chat.js');
let hordeChatPayload;
globalThis.fetch = async (url, options = {}) => {
  assert.match(String(url), /oai\.aihorde\.net\/v1\/chat\/completions/);
  assert.equal(options.headers.Authorization, 'Bearer 0000000000');
  hordeChatPayload = JSON.parse(options.body);
  return new Response(JSON.stringify({ model: 'public/model-a', choices: [{ message: { content: 'Analisi completata.' } }], usage: { prompt_tokens: 20, completion_tokens: 10, total_tokens: 30 } }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const hordeChatResponse = await hordeChat({
  request: new Request('https://pricepulse.test/api/providers/aihorde/chat', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ model: 'public/model-a', prompt: 'Analizza questi risultati web.' }),
  }), env: {},
});
const hordeChatJson = await hordeChatResponse.json();
assert.equal(hordeChatResponse.status, 200);
assert.equal(hordeChatJson.text, 'Analisi completata.');
assert.equal(hordeChatJson.anonymous, true);
assert.equal(hordeChatPayload.model, 'public/model-a');
assert.equal(hordeChatPayload.max_tokens, 512);
// Restore the Shopping response fixture for the Secret-fallback regression below.
globalThis.fetch = async (url) => {
  serpRequestUrl = String(url);
  return new Response(JSON.stringify({ shopping_results: [
    { product_id: 'same-model-id', title: 'Sony Headphones WH-1000XM5', extracted_price: 199.9, price: '199,90 €', source: 'Amazon.it', product_link: 'https://www.amazon.it/dp/B000000001', snippet: 'Cuffie wireless' },
    { product_id: 'same-model-id', title: 'Sony Headphones WH-1000XM5', extracted_price: 249.9, price: '249,90 €', source: 'eBay.it', product_link: 'https://www.ebay.it/itm/123456789', snippet: 'Cuffie wireless' },
  ] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
// A Cloudflare Secret remains a working fallback when the request has no key.
serpApiEnv.SERPAPI_API_KEY = 'private-test-serp-key';
const serpSecretFallbackResponse = await serpApiSearch({
  request: new Request('https://pricepulse.test/api/providers/serpapi/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ query: 'Sony WH-1000XM5' }),
  }), env: serpApiEnv,
});
assert.equal(serpSecretFallbackResponse.status, 200);
assert.match(serpRequestUrl, /api_key=private-test-serp-key/);
assert.equal(JSON.stringify(await serpSecretFallbackResponse.json()).includes('private-test-serp-key'), false);
// Invalid credentials are rejected before contacting the upstream API.
const badSerpKeyResponse = await serpApiSearch({
  request: new Request('https://pricepulse.test/api/providers/serpapi/search', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test' },
    body: JSON.stringify({ query: 'Sony WH-1000XM5', apiKey: 'bad\nkey' }),
  }), env: {},
});
assert.equal(badSerpKeyResponse.status, 400);
globalThis.fetch = originalFetch;

// Generic JSON webhook test and signed price alert.
const { onRequestPost: webhookTest } = await import('../functions/api/bot/webhook/test.js');
const { onRequestPost: webhookNotify } = await import('../functions/api/bot/webhook/notify.js');
const webhookEnv = {
  BOT_WEBHOOK_URL: 'https://hooks.example.test/pricepulse',
  BOT_WEBHOOK_TOKEN: 'webhook-bearer-test-token',
  PRICEPULSE_SIGNING_SECRET: 'test-pricepulse-signing-secret',
};
let webhookPayload = null;
let webhookHeaders = null;
globalThis.fetch = async (url, options = {}) => {
  assert.equal(String(url), webhookEnv.BOT_WEBHOOK_URL);
  webhookHeaders = options.headers || {};
  webhookPayload = JSON.parse(options.body || '{}');
  return new Response(JSON.stringify({ accepted: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const webhookTestResponse = await webhookTest({
  request: new Request('https://pricepulse.test/api/bot/webhook/test', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.90' }, body: '{}',
  }), env: webhookEnv,
});
assert.equal(webhookTestResponse.status, 200);
assert.equal((await webhookTestResponse.json()).ok, true);
assert.equal(webhookHeaders.Authorization, `Bearer ${webhookEnv.BOT_WEBHOOK_TOKEN}`);
assert.equal(webhookPayload.event, 'connection.test');

const webhookOffer = {
  title: 'Notebook webhook test', price: 399, reference: 699, currency: 'EUR', store: 'Amazon',
  seller: 'Seller test', url: 'https://www.amazon.it/dp/B000000099', riskScore: 32,
  fetchedAt: '2026-12-03T15:15:00.000Z',
};
webhookOffer.proof = await createListingProof(webhookEnv, {
  url: webhookOffer.url, price: webhookOffer.price, title: webhookOffer.title, fetchedAt: webhookOffer.fetchedAt,
});
const webhookNotifyResponse = await webhookNotify({
  request: new Request('https://pricepulse.test/api/bot/webhook/notify', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.91' },
    body: JSON.stringify({ minDiscount: 35, offers: [webhookOffer] }),
  }), env: webhookEnv,
});
const webhookNotifyJson = await webhookNotifyResponse.json();
assert.equal(webhookNotifyResponse.status, 200);
assert.equal(webhookNotifyJson.sent, true);
assert.equal(webhookNotifyJson.count, 1);
assert.equal(webhookPayload.event, 'price.anomaly');
assert.match(webhookPayload.text, /Notebook webhook test/);
assert.equal(webhookPayload.offers[0].price, 399);

const webhookDuplicateResponse = await webhookNotify({
  request: new Request('https://pricepulse.test/api/bot/webhook/notify', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.92' },
    body: JSON.stringify({ minDiscount: 35, offers: [webhookOffer] }),
  }), env: webhookEnv,
});
assert.equal((await webhookDuplicateResponse.json()).sent, false);

const unsafeWebhook = await webhookTest({
  request: new Request('https://pricepulse.test/api/bot/webhook/test', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://pricepulse.test', 'CF-Connecting-IP': '192.0.2.93' }, body: '{}',
  }), env: { BOT_WEBHOOK_URL: 'http://localhost:3000/hook' },
});
assert.equal(unsafeWebhook.status, 503);

globalThis.fetch = originalFetch;
console.log('Optional API provider, Telegram status and generic bot webhook tests: OK');
