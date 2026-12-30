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
  const calls = { purili: [], searchia: [] };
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
    assert.equal(result.queriesUsed, 10);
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
  } finally { globalThis.fetch = originalFetch; }
});

test("una risposta Purili 503 apre il circuito dopo un solo retry e salta le query restanti", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 10 });
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(calls.purili.length, 2);
    assert.equal(calls.searchia.length, 1);
    assert.ok(result.engineStatus.some(x => String(x.error || "").includes("query successive saltate")));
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


test("SearXNG entra come terzo motore quando Purili è 503 e Searchia restituisce 404", async () => {
  const calls = { purili: 0, searchia: 0, searx: 0 };
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "puri.li" && url.pathname === "/api/search") {
      calls.purili++;
      return new Response(JSON.stringify({ error: "index unavailable" }), { status: 503, headers: { "content-type": "application/json", "retry-after": "0" } });
    }
    if ((url.hostname === "www.searchia.com" || url.hostname === "searchia.com") && url.pathname === "/api") {
      calls.searchia++;
      return new Response("Not found", { status: 404, headers: { "content-type": "text/plain" } });
    }
    if (["shrt.win", "searx.ononoki.org", "www.isci.si"].includes(url.hostname) && url.pathname === "/search") {
      calls.searx++;
      const query = url.searchParams.get("q") || "";
      return new Response(JSON.stringify({ results: [
        { title: "Sony WH-1000XM5 cuffie wireless", url: "https://example-product.test/sony-wh1000xm5", content: "Cuffie over ear wireless Sony WH-1000XM5, prezzo € 249,90, rating 4.6/5 stars" }
      ], number_of_results: 1 }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.hostname === "puri.li" && url.pathname === "/api/context") {
      return new Response(JSON.stringify({ content: "Cuffie Sony WH-1000XM5 rating 4.6/5 stars", coverage: "stored-extracted-passages" }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.protocol === "https:") {
      return new Response("<html><head><title>Product</title></head><body>Product</body></html>", { status: 200, headers: { "content-type": "text/html" } });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  try {
    const result = await runWebSearch("Sony WH-1000XM5", {});
    assert.equal(calls.purili, 2);
    assert.equal(calls.searchia, 2);
    assert.equal(calls.searx, 4);
    assert.ok(result.engineStatus.some(x => x.source === "SearXNG" && x.ok));
    assert.ok(result.items.some(x => x.source === "SearXNG public instance"));
  } finally { globalThis.fetch = originalFetch; }
});

test.after(() => { globalThis.fetch = originalFetch; });


test("la soglia minima di rating è configurabile a mezze stelle", () => {
  const base = {
    title: "Sony WH-1000XM5 cuffie wireless",
    description: "Cuffie over-ear Sony WH-1000XM5",
    currentPrice: 199.99,
    ratingValue: 2.8,
    ratingSource: "Schema.org AggregateRating",
    searchKind: "exact",
    relevance: 1
  };
  assert.equal(assessProductMatch("Sony WH-1000XM5", base, 3).ratingEligible, false);
  assert.equal(assessProductMatch("Sony WH-1000XM5", base, 2.5).ratingEligible, true);
  assert.equal(assessProductMatch("Sony WH-1000XM5", base, 3.5).ratingEligible, false);
  assert.equal(assessProductMatch("Sony WH-1000XM5", { ...base, ratingSource: "" }, 0).ratingEligible, false);
});


test("soglia 0 non ammette prodotti privi del valore rating anche se hanno una fonte testuale", () => {
  const item = {
    title: "Sony WH-1000XM5 cuffie wireless",
    description: "Cuffie over-ear Sony WH-1000XM5",
    currentPrice: 199.99,
    ratingValue: null,
    ratingSource: "pagina prodotto",
    searchKind: "exact",
    relevance: 1
  };
  assert.equal(assessProductMatch("Sony WH-1000XM5", item, 0).ratingEligible, false);
});
