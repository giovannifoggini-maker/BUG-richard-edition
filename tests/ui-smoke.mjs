import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
assert.equal(scripts.length, 1, 'Expected one inline application script');
new Function(scripts[0]); // Compile the actual browser script without running DOM side effects.

for (const id of [
  'serpapi-key',
  'serpapi-remember-key',
  'serpapi-key-save',
  'serpapi-key-clear',
  'history-product-select',
  'price-history-chart',
  'web-search-form',
  'web-search-results',
  'aihorde-model',
  'aihorde-prompt',
  'aihorde-run',
]) {
  assert.ok(html.includes(`id="${id}"`), `Missing UI control: ${id}`);
}

assert.ok(html.includes("serpapiKey:'foglabs_pp_serpapi_key_v1'"), 'Remembered API key storage slot missing');
assert.ok(html.includes('function initializeSerpApiKey()'), 'API key restore function missing');
assert.ok(html.includes('function saveSerpApiKey()'), 'API key save function missing');
assert.ok(html.includes('function clearSerpApiKey()'), 'API key clear function missing');
assert.ok(html.includes('function buildProductHistory(x)'), 'Selected-product history chart missing');
assert.ok(html.includes('historyKey:key'), 'Direct page scan does not attach a product history key');
assert.ok(html.includes('scanHistory.push({key:historyKey'), 'Provider observations are not recorded for product history');
assert.ok(html.includes('RICHARD EDITION · v3.6.0 MAC GLOW'), 'FogLabs Richard Edition branding/version missing');
assert.ok(html.includes("mode:'web'"), 'Google organic web search mode missing');
assert.ok(html.includes('function loadHordeModels()'), 'AI Horde public model manager missing');
assert.ok(html.includes('function runHordeAnalysis()'), 'AI Horde analysis handler missing');
assert.ok(html.includes('href="./favicon.svg"'), 'Favicon is not linked');

console.log('PricePulse UI smoke tests: API memory controls, FogLabs branding, favicon and product history chart OK');

// Exercise the actual API-key persistence helpers with a tiny browser-like test harness.
import vm from 'node:vm';
const helperStart = html.indexOf('function updateSerpApiStatus()');
const helperEnd = html.indexOf('async function loadIntegrationStatus()', helperStart);
assert.ok(helperStart >= 0 && helperEnd > helperStart, 'API key helper block not found');
const stored = new Map();
const nodes = {
  '#serpapi-key': { value: 'sample-private-key', type: 'password' },
  '#serpapi-remember-key': { checked: true },
  '#serpapi-status': { className: '', innerHTML: '' },
  '#serpapi-key-toggle': { textContent: 'Mostra' },
};
const context = {
  STORAGE: { serpapiKey: 'foglabs_pp_serpapi_key_v1' },
  sessionSerpApiKey: '',
  integrationsState: { serpapi: { configured: false } },
  $: (selector) => nodes[selector] || null,
  read: (key, fallback) => stored.has(key) ? JSON.parse(stored.get(key)) : fallback,
  write: (key, value) => stored.set(key, JSON.stringify(value)),
  localStorage: { removeItem: (key) => stored.delete(key) },
  toast: () => {},
  esc: (value) => String(value ?? ''),
};
vm.createContext(context);
vm.runInContext(html.slice(helperStart, helperEnd), context);
vm.runInContext('saveSerpApiKey()', context);
assert.equal(JSON.parse(stored.get('foglabs_pp_serpapi_key_v1')), 'sample-private-key');

nodes['#serpapi-key'].value = '';
nodes['#serpapi-remember-key'].checked = false;
context.sessionSerpApiKey = '';
vm.runInContext('initializeSerpApiKey()', context);
assert.equal(nodes['#serpapi-key'].value, 'sample-private-key', 'Saved key was not restored to the input');
assert.equal(nodes['#serpapi-remember-key'].checked, true, 'Remember checkbox did not restore its saved state');
vm.runInContext('clearSerpApiKey()', context);
assert.equal(stored.has('foglabs_pp_serpapi_key_v1'), false, 'Clear did not delete the persisted API key');

// Exercise the real selected-product chart helper with historical observations.
const chartStart = html.indexOf('function buildProductHistory(x)');
const chartEnd = html.indexOf('function detail(id)', chartStart);
assert.ok(chartStart >= 0 && chartEnd > chartStart, 'Product history helper not found');
const chartContext = {
  scanHistory: [
    { key: 'model:headset', currency: 'EUR', price: 189.99, date: '2026-11-20T12:00:00.000Z', store: 'Store A' },
    { key: 'model:headset', currency: 'EUR', price: 169.99, date: '2026-11-27T12:00:00.000Z', store: 'Store B' },
    { key: 'model:headset', currency: 'EUR', price: 179.99, date: '2026-12-02T12:00:00.000Z', store: 'Store C' },
  ],
  productKey: () => 'model:headset',
  money: (value, currency) => `${Number(value).toFixed(2)} ${currency}`,
  esc: (value) => String(value ?? '').replace(/[&<>"']/g, ''),
};
vm.createContext(chartContext);
vm.runInContext(html.slice(chartStart, chartEnd), chartContext);
const detailChart = vm.runInContext("buildProductHistory({historyKey:'model:headset',title:'Headset',price:179.99,currency:'EUR'})", chartContext);
assert.ok(detailChart.includes('<svg'), 'Selected product chart did not render an SVG chart');
assert.ok(detailChart.includes('169.99 EUR'), 'Selected product chart did not calculate its observed minimum');
assert.ok(detailChart.includes('189.99 EUR'), 'Selected product chart did not calculate its observed maximum');

console.log('PricePulse behavior tests: API key save/restore/clear and selected-product graph calculations OK');


// Verify the market reference uses a median across distinct stores, not a
// leave-one-out peer median that can falsely flag two low but consistent offers.
const marketStart = html.indexOf('function median(values)');
const marketEnd = html.indexOf('function guessCategory(title)', marketStart);
assert.ok(marketStart >= 0 && marketEnd > marketStart, 'Market reference helpers not found');
const marketContext = { clean: (v) => String(v ?? '').toLowerCase().trim() };
vm.createContext(marketContext);
vm.runInContext(html.slice(marketStart, marketEnd), marketContext);
const stableGroup = vm.runInContext("marketReference([{store:'Amazon',price:99},{store:'eBay',price:105},{store:'Unieuro',price:250}],3)", marketContext);
assert.equal(stableGroup.price, 105, 'Full market median should not be inflated by one expensive store');
assert.equal(stableGroup.storeCount, 3);
const duplicateStoreGroup = vm.runInContext("marketReference([{store:'Amazon',price:99},{store:'Amazon',price:101},{store:'eBay',price:105}],3)", marketContext);
assert.equal(duplicateStoreGroup, null, 'Multiple offers from one store must not count as separate stores');
const lowOutlierGroup = vm.runInContext("marketReference([{store:'Amazon',price:49},{store:'eBay',price:199},{store:'Unieuro',price:210}],3)", marketContext);
assert.equal(lowOutlierGroup.price, 199, 'A genuine low-price outlier should be compared to the normal-store median');
console.log('PricePulse market-reference regression tests: distinct-store median and outlier handling OK');


// Existing provider cases must update, resolve out of the active feed, and
// produce another notification only when the listing becomes anomalous or drops further.
const syncStart = html.indexOf('function syncProviderAlert(item,newAlerts)');
const syncEnd = html.indexOf('async function runProviderSearch(event)', syncStart);
assert.ok(syncStart >= 0 && syncEnd > syncStart, 'Provider alert synchronization helper not found');
const syncContext = { alerts: [], Number, Math };
vm.createContext(syncContext);
vm.runInContext(html.slice(syncStart, syncEnd), syncContext);
vm.runInContext("syncProviderAlert({id:'listing-1',isAnomaly:true,isPriceAnomaly:true,price:100},newAlerts)", Object.assign(syncContext,{newAlerts:[]}));
assert.equal(syncContext.alerts.length, 1, 'New anomalous listing was not stored');
const unchangedAlerts=[];
vm.runInContext("syncProviderAlert({id:'listing-1',isAnomaly:true,isPriceAnomaly:true,price:100},newAlerts)", Object.assign(syncContext,{newAlerts:unchangedAlerts}));
assert.equal(unchangedAlerts.length, 0, 'Unchanged price should not retrigger a notification');
const droppedAlerts=[];
vm.runInContext("syncProviderAlert({id:'listing-1',isAnomaly:true,isPriceAnomaly:true,price:80},newAlerts)", Object.assign(syncContext,{newAlerts:droppedAlerts}));
assert.equal(droppedAlerts.length, 1, 'Further price drop should be eligible for a new notification');
vm.runInContext("syncProviderAlert({id:'listing-1',isAnomaly:false,isPriceAnomaly:false,price:120},newAlerts)", Object.assign(syncContext,{newAlerts:[]}));
assert.equal(syncContext.alerts.length, 0, 'Resolved provider listing should leave the active anomaly feed');
console.log('PricePulse provider alert lifecycle tests: update, duplicate suppression, price-drop notification and resolution OK');
