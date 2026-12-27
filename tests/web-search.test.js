import test from "node:test";
import assert from "node:assert/strict";
import {
  runWebSearch, buildAutomaticSearchQueries, buildAutomaticSearchPlan,
  buildResearchPlan, assessProductMatch, inferProductCategory
} from "../lib/deal-radar-core.js";

const originalFetch = globalThis.fetch;

function fakeResult(domain, i = 1) {
  const storeTitle = domain.split(".")[0];
  return {
    title: `Samsung 990 Pro 2 TB SSD - ${storeTitle}`,
    url: `https://${domain}/product/990-pro-${i}`,
    description: `SSD Samsung 990 Pro NVMe 2 TB prezzo € ${119 + i},90 valutazione 4,6/5 stelle e 125 recensioni`
  };
}

function mockPuriliAndSearchia({ failPuriliCount = 0 } = {}) {
  const calls = { purili: [], searchia: [], firecrawl: [] };
  let failures = 0;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "puri.li" && url.pathname === "/api/search") {
      const query = url.searchParams.get("q") || "";
      calls.purili.push(query);
      if (failures < failPuriliCount) {
        failures++;
        return new Response(JSON.stringify({ error: "temporary" }), { status: 503, headers: { "retry-after": "0" } });
      }
      const domain = query.match(/site:([a-z0-9.-]+)/i)?.[1] || "amazon.it";
      const item = fakeResult(domain, calls.purili.length);
      return new Response(JSON.stringify({ results: [item], total: 1, hasNext: false, page: 1 }), {
        status: 200, headers: { "content-type": "application/json" }
      });
    }
    if (url.hostname === "www.searchia.com" && url.pathname === "/api") {
      calls.searchia.push(JSON.parse(init.body || "{}").query);
      return new Response(JSON.stringify({
        query: "test", type: "web", page: 0,
        results: { web: { results: [fakeResult("eprice.it", 77)] } },
        related: []
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.hostname === "www.searchia.com" && url.pathname === "/api/") {
      calls.searchia.push(JSON.parse(init.body || "{}").query);
      return new Response(JSON.stringify({ results: { web: { results: [fakeResult("eprice.it", 78)] } } }), { status: 200 });
    }
    if (url.hostname === "api.firecrawl.dev" && url.pathname === "/v2/search") {
      const payload = JSON.parse(init.body || "{}");
      calls.firecrawl.push(payload.query);
      return new Response(JSON.stringify({
        success: true,
        data: { web: [fakeResult("amazon.it", 81), fakeResult("mediaworld.it", 82)] }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.hostname === "puri.li" && url.pathname === "/api/context") {
      return new Response(JSON.stringify({ content: "SSD NVMe 2 TB rating 4,6/5 stelle", coverage: "stored-extracted-passages" }), { status: 200 });
    }
    // Product-page fetches are optional; return a harmless page with no extra claims.
    if (url.protocol === "https:") {
      return new Response("<!doctype html><html><head><title>Product</title></head><body>Product</body></html>", {
        status: 200, headers: { "content-type": "text/html" }
      });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  return calls;
}

test("il piano di ricerca ha query dedicate a più negozi senza generazione AI", () => {
  const plan = buildAutomaticSearchPlan("Samsung 990 Pro 2 TB");
  const queries = buildAutomaticSearchQueries("Samsung 990 Pro 2 TB");
  const domains = ["amazon.it", "ebay.it", "mediaworld.it", "unieuro.it", "euronics.it", "aliexpress.com", "idealo.it", "trovaprezzi.it"];
  assert.equal(plan.length, 10);
  for (const domain of domains) assert.ok(plan.some(item => item.query.includes(`site:${domain}`)), `missing ${domain}`);
  assert.ok(plan.some(item => item.kind === "related"));
  assert.equal(queries.length, plan.length);
});

test("buildResearchPlan non usa env.AI o altri provider: è un piano multi-sito statico", () => {
  let aiCalls = 0;
  const result = buildResearchPlan("Samsung 990 Pro 2 TB", { AI: { run: async () => { aiCalls++; throw new Error("must not be called"); } } }, []);
  assert.equal(aiCalls, 0);
  assert.match(result.expansionSource, /nessuna IA aggiuntiva/);
  assert.ok(result.plan.some(item => item.query.includes("site:amazon.it")));
  assert.ok(result.plan.some(item => item.query.includes("site:mediaworld.it")));
});

test("riconosce le categorie usate per cercare alternative di negozio e prodotto", () => {
  assert.equal(inferProductCategory("Samsung 990 Pro 2 TB")?.id, "ssd");
  assert.equal(inferProductCategory("WD Black SN850X NVMe 2TB")?.id, "ssd");
  assert.equal(inferProductCategory("Sony WH-1000XM5")?.id, "headphones");
  assert.equal(inferProductCategory("ASUS ROG Strix")?.id, "gaming-laptop");
});

test("la ricerca esegue query site: in sequenza su più negozi e riporta i domini", async () => {
  const calls = mockPuriliAndSearchia();
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    const searchedQueries = calls.purili;
    assert.equal(searchedQueries.length, 10);
    for (const domain of ["amazon.it", "ebay.it", "mediaworld.it", "unieuro.it", "euronics.it", "aliexpress.com", "idealo.it", "trovaprezzi.it"]) {
      assert.ok(searchedQueries.some(q => q.includes(`site:${domain}`)), `domain not queried: ${domain}`);
    }
    assert.equal(result.queriesUsed, 12);
    assert.equal(result.sitesAttempted.length, 8);
    assert.ok(result.sitesWithResults.length >= 7);
    assert.ok(result.items.length > 0);
  } finally { globalThis.fetch = originalFetch; }
});

test("Searchia viene usato come secondo indice e il parser legge il campo results.web.results", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 2 });
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(calls.searchia.length, 1);
    assert.ok(result.engineStatus.some(x => x.source === "Searchia" && x.ok));
    assert.ok(result.items.some(x => new URL(x.url).hostname === "eprice.it"));
    assert.equal(calls.firecrawl.length, 1);
    assert.ok(result.engineStatus.some(x => x.source === "Firecrawl" && x.ok));
  } finally { globalThis.fetch = originalFetch; }
});

test("una risposta 503 apre il circuit breaker dopo un retry e non produce raffiche", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 4 });
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    // Una query Purili fallisce dopo un solo retry; le altre vengono saltate.
    assert.equal(calls.purili.length, 2);
    assert.equal(calls.searchia.length, 1);
    assert.equal(calls.firecrawl.length, 1);
    assert.ok(result.engineStatus.some(x => /indice temporaneamente non disponibile/i.test(String(x.error || ""))));
  } finally { globalThis.fetch = originalFetch; }
});

test("un prodotto correlato SSD con rating e capacità compatibile viene riconosciuto", () => {
  const candidate = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "WD Black SN850X NVMe SSD 2TB",
    description: "SSD PCIe 4.0 M.2",
    currentPrice: 109.90, ratingValue: 4.6,
    ratingSource: "Schema.org AggregateRating", searchKind: "related"
  });
  assert.equal(candidate.relatedCandidate, true);
  assert.equal(candidate.comparableCandidate, false);
  assert.equal(candidate.matchType, "related");
});

test("non presenta un SSD da 1 TB come alternativa equivalente a uno da 2 TB", () => {
  const candidate = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "WD Black SN850X 1TB NVMe SSD",
    description: "SSD PCIe 4.0 M.2",
    currentPrice: 89.90, ratingValue: 4.6,
    ratingSource: "Schema.org AggregateRating", searchKind: "related"
  });
  assert.equal(candidate.sameCategory, true);
  assert.equal(candidate.relatedSpecsCompatible, false);
  assert.equal(candidate.relatedCandidate, false);
});

test("un prodotto di categoria diversa non viene promosso ad alternativa", () => {
  const candidate = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "Monitor gaming 27 pollici", description: "Monitor IPS 144Hz",
    currentPrice: 149, ratingValue: 4.5,
    ratingSource: "Schema.org AggregateRating", searchKind: "related"
  });
  assert.equal(candidate.relatedCandidate, false);
});

test("mantiene il filtro minimo obbligatorio di 3 stelle su 5", () => {
  const low = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "Samsung 990 Pro 2 TB SSD", description: "SSD NVMe",
    currentPrice: 100, ratingValue: 2.9, ratingSource: "rating", searchKind: "exact"
  });
  assert.equal(low.ratingEligible, false);
});

test("un modello esatto con rating verificato e prezzo rimane confrontabile", () => {
  const candidate = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "Samsung 990 Pro 2 TB SSD", description: "SSD NVMe",
    currentPrice: 119, ratingValue: 4.6,
    ratingSource: "Schema.org AggregateRating", searchKind: "exact"
  });
  assert.equal(candidate.comparableCandidate, true);
  assert.equal(candidate.matchType, "exact");
});

test("il piano multi-sito non inserisce un binding Workers AI obbligatorio", () => {
  const result = buildResearchPlan("ASUS ROG gaming notebook", { AI: null }, []);
  assert.ok(!result.expansionSource.includes("Workers AI"));
  assert.ok(result.plan.some(item => item.query.includes("site:amazon.it")));
});

test.after(() => { globalThis.fetch = originalFetch; });


test("Firecrawl keyless viene usato come terzo motore quando Purili e Searchia non funzionano", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 2 });
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "www.searchia.com" && url.pathname.startsWith("/api")) {
      calls.searchia.push(JSON.parse(init.body || "{}").query);
      return new Response(JSON.stringify({ error: "not found" }), { status: 404 });
    }
    if (url.hostname === "searchia.com" && url.pathname.startsWith("/api")) {
      calls.searchia.push(JSON.parse(init.body || "{}").query);
      return new Response(JSON.stringify({ error: "not found" }), { status: 404 });
    }
    if (url.hostname === "api.firecrawl.dev") {
      const payload = JSON.parse(init.body || "{}");
      calls.firecrawl.push(payload.query);
      assert.deepEqual(payload.sources, ["web"]);
      assert.ok(Array.isArray(payload.includeDomains));
      assert.equal(new Headers(init.headers).has("authorization"), false);
      return new Response(JSON.stringify({ success: true, data: { web: [fakeResult("amazon.it", 90)] } }), { status: 200 });
    }
    // Keep Purili deterministic by delegating to the pre-existing mocked fetch.
    return previousFetch(input, init);
  };
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(calls.firecrawl.length, 1);
    assert.ok(result.items.some(item => new URL(item.url).hostname === "amazon.it"));
  } finally { globalThis.fetch = previousFetch; }
});
