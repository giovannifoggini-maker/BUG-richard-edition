import test from "node:test";
import assert from "node:assert/strict";
import { runWebSearch, buildAutomaticSearchQueries, assessProductMatch } from "../lib/deal-radar-core.js";

const originalFetch = globalThis.fetch;
function makeProducts(count = 8) {
  return Array.from({ length: count }, (_, i) => ({
    title: `Samsung 990 Pro 2 TB SSD ${i + 1}`,
    url: `https://shop${i + 1}.example.it/product/${i + 1}`,
    description: `Samsung 990 Pro 2 TB prezzo € ${119 + i},00 rating 4,5/5 stelle`,
    source: "crawled"
  }));
}

test("usa Purili con una sola richiesta quando il primo batch è sufficiente", async () => {
  let puriliCalls = 0;
  let searchiaCalls = 0;
  globalThis.fetch = async input => {
    const url = String(input);
    if (url.startsWith("https://puri.li/api/search")) {
      puriliCalls++;
      return new Response(JSON.stringify({ results: makeProducts(8), total: 8 }), { status: 200 });
    }
    if (url.startsWith("https://www.searchia.com/api")) {
      searchiaCalls++;
      return new Response(JSON.stringify({ results: { web: { results: [] } } }), { status: 200 });
    }
    throw new Error(`Unexpected fetch ${url}`);
  };
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(result.items.length, 8);
    assert.equal(result.queriesUsed, 1);
    assert.equal(puriliCalls, 1);
    assert.equal(searchiaCalls, 0);
    assert.equal(result.searchStatus, "complete");
  } finally { globalThis.fetch = originalFetch; }
});

test("ritenta una sola volta Purili dopo un HTTP 503", async () => {
  let calls = 0;
  globalThis.fetch = async input => {
    if (!String(input).startsWith("https://puri.li/api/search")) throw new Error(`Unexpected fetch ${String(input)}`);
    calls++;
    if (calls === 1) return new Response(JSON.stringify({ error: "temporary" }), { status: 503, headers: { "retry-after": "0" } });
    return new Response(JSON.stringify({ results: makeProducts(7), total: 7 }), { status: 200 });
  };
  try {
    const result = await runWebSearch("Samsung 990 Pro 2 TB", {});
    assert.equal(calls, 2);
    assert.equal(result.items.length, 7);
    assert.equal(result.searchStatus, "complete");
  } finally { globalThis.fetch = originalFetch; }
});

test("non proclama un vincitore SKU per richieste generiche", () => {
  const candidate = assessProductMatch("asus rog", {
    title: "ASUS ROG gaming laptop", description: "ASUS ROG notebook", currentPrice: 1200,
    ratingValue: 4.4, ratingSource: "Schema.org AggregateRating"
  });
  assert.equal(candidate.comparableCandidate, false);
});

test("può confrontare un modello preciso con rating e prezzo verificati", () => {
  const candidate = assessProductMatch("Samsung 990 Pro 2 TB", {
    title: "Samsung 990 Pro 2 TB SSD", description: "", currentPrice: 119,
    ratingValue: 4.6, ratingSource: "Schema.org AggregateRating"
  });
  assert.equal(candidate.comparableCandidate, true);
});

test("genera al massimo due query sequenziali", () => {
  const queries = buildAutomaticSearchQueries("Trova Samsung 990 Pro 2 TB al prezzo più basso");
  assert.equal(queries.length, 2);
  assert.match(queries[0], /Samsung 990 Pro 2 TB/i);
});
