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

function rssItem(domain, i = 1) {
  return `<item><title><![CDATA[Samsung 990 Pro 2 TB SSD - ${domain}]]></title><link>https://${domain}/product/ssd-${i}</link><description><![CDATA[Prezzo € ${119 + i},90 valutazione 4,6/5 stelle e 125 recensioni]]></description></item>`;
}

function mockPuriliAndSearchia({ failPuriliCount = 0, searchiaStatus = 200, bingEmpty = false, firecrawlEmpty = false } = {}) {
  const calls = { purili: [], searchia: [], bing: [], firecrawl: [], searx: [] };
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
      if (searchiaStatus !== 200) return new Response("error", { status: searchiaStatus });
      return new Response(JSON.stringify({
        query: "test", type: "web", page: 0,
        results: { web: { results: [fakeResult("eprice.it", 77)] } }, related: []
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.hostname === "searchia.com") {
      throw new Error("Il codice non deve chiamare l'host Searchia senza www");
    }
    if (url.hostname === "www.bing.com" && url.pathname === "/search") {
      calls.bing.push(url.searchParams.get("q") || "");
      const domain = calls.bing.length === 1 ? "amazon.it" : "mediaworld.it";
      const xml = bingEmpty ? "<rss><channel></channel></rss>" : `<rss><channel>${rssItem(domain,calls.bing.length)}</channel></rss>`;
      return new Response(xml, { status: 200, headers: { "content-type": "application/rss+xml" } });
    }
    if (url.hostname === "api.firecrawl.dev" && url.pathname === "/v2/search") {
      calls.firecrawl.push(JSON.parse(init.body || "{}"));
      const web = firecrawlEmpty ? [] : [fakeResult("unieuro.it", 89)];
      return new Response(JSON.stringify({ success: true, data: { web } }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (["shrt.win", "searx.ononoki.org", "www.isci.si"].includes(url.hostname) && url.pathname === "/search") {
      calls.searx.push(url.hostname);
      return new Response(JSON.stringify({ results: [] }), { status: 200, headers: { "content-type": "application/json" } });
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
    assert.equal(calls.bing.length, 2);
    assert.ok(result.engineStatus.some(x => x.source === "Searchia" && x.ok));
    assert.ok(result.items.some(x => new URL(x.url).hostname === "eprice.it"));
    assert.ok(result.items.some(x => new URL(x.url).hostname === "amazon.it"));
  } finally { globalThis.fetch = originalFetch; }
});

test("una risposta Purili 503 apre subito il circuito e salta le query restanti", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 10 });
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(calls.purili.length, 1);
    assert.equal(calls.searchia.length, 1);
    assert.ok(result.engineStatus.some(x => String(x.error || "").includes("Circuito aperto")));
    assert.equal(calls.bing.length, 2);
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


test("Searchia chiama solo l'endpoint canonico documentato con www", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 2 });
  try {
    const result = await runWebSearch("Sony WH-1000XM5", {});
    assert.equal(calls.searchia.length, 1);
    assert.ok(result.engineStatus.some(x => x.source === "Searchia" && x.ok));
  } finally { globalThis.fetch = originalFetch; }
});

test("Bing RSS entra come fallback senza chiave API quando Purili e Searchia falliscono", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 2, searchiaStatus: 404 });
  try {
    const result = await runWebSearch("Sony WH-1000XM5", {});
    assert.equal(calls.bing.length, 2);
    assert.ok(result.engineStatus.some(x => x.source === "Bing RSS" && x.ok && x.results > 0));
    assert.ok(result.items.some(x => x.source === "Bing RSS Search"));
  } finally { globalThis.fetch = originalFetch; }
});

test("Firecrawl keyless entra dopo Bing senza inviare Authorization", async () => {
  const calls = mockPuriliAndSearchia({ failPuriliCount: 2, searchiaStatus: 404, bingEmpty: true });
  try {
    const result = await runWebSearch("Sony WH-1000XM5", {});
    assert.equal(calls.firecrawl.length, 1);
    assert.ok(result.engineStatus.some(x => x.source === "Firecrawl" && x.ok));
    assert.ok(result.items.some(x => x.source === "Firecrawl Search keyless"));
  } finally { globalThis.fetch = originalFetch; }
});

test("se tutti gli indici pubblici falliscono, la ricerca restituisce diagnostica e non tenta SearXNG", async () => {
  const calls = { purili: 0, searchia: 0, bing: 0, firecrawl: 0 };
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(String(input));
    if (url.hostname === "puri.li" && url.pathname === "/api/search") {
      calls.purili++;
      return new Response("unavailable", { status: 503, headers: { "content-type": "text/plain" } });
    }
    if (url.hostname === "www.searchia.com" && url.pathname === "/api") {
      calls.searchia++;
      return new Response("Not found", { status: 404 });
    }
    if (url.hostname === "www.bing.com" && url.pathname === "/search") {
      calls.bing++;
      return new Response("<rss><channel></channel></rss>", { status: 200, headers: { "content-type": "application/rss+xml" } });
    }
    if (url.hostname === "api.firecrawl.dev" && url.pathname === "/v2/search") {
      calls.firecrawl++;
      return new Response(JSON.stringify({ success: true, data: { web: [] } }), { status: 200, headers: { "content-type": "application/json" } });
    }
    throw new Error(`Richiesta inattesa: ${url}`);
  };
  try {
    await assert.rejects(() => runWebSearch("Sony WH-1000XM5", {}), /Purili|Searchia|Bing RSS|Firecrawl/);
    assert.equal(calls.purili, 1);
    assert.equal(calls.searchia, 1);
    assert.equal(calls.bing, 2);
    assert.equal(calls.firecrawl, 1);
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
