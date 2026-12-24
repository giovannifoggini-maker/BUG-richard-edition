import { fetchDeals, filterDeals } from "./sources.js";
import { analyzeDeal } from "./aiHorde.js";
import { sendGoogleChat } from "./googleChat.js";

const json = (data, status = 200) => new Response(JSON.stringify(data, null, 2), {
  status, headers: { "Content-Type": "application/json; charset=utf-8" }
});

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function readJson(kv, key, fallback) {
  const value = await kv.get(key, "json");
  return value ?? fallback;
}

async function processDeals(env) {
  const fetched = await fetchDeals(env);
  const qualified = filterDeals(fetched, env);
  const maxDeals = Math.max(1, Math.min(20, Number(env.MAX_DEALS_PER_RUN || 8)));
  const deals = qualified.slice(0, maxDeals);
  let sent = 0, skipped = 0, errors = 0;

  for (const deal of deals) {
    try {
      const hash = await sha256(deal.id);
      const historyKey = `history:${hash}`;
      const sentKey = `sent:${hash}`;
      const history = await readJson(env.DEALS_KV, historyKey, []);

      // Записываем наблюдение, даже если цена не изменилась.
      const last = history.at(-1);
      if (!last || last.price !== deal.currentPrice) {
        history.push({ timestamp: deal.timestamp, price: deal.currentPrice });
        const limit = Math.max(10, Math.min(180, Number(env.HISTORY_LIMIT || 90)));
        while (history.length > limit) history.shift();
        await env.DEALS_KV.put(historyKey, JSON.stringify(history));
      }

      const previousNotification = await readJson(env.DEALS_KV, sentKey, null);
      // Не повторять один и тот же алерт; повторно уведомлять только при calo di prezzo.
      if (previousNotification && deal.currentPrice >= previousNotification.price) {
        skipped++;
        continue;
      }

      const verdict = await analyzeDeal(deal, history, env);
      await sendGoogleChat(env, deal, history, verdict);

      const latest = await readJson(env.DEALS_KV, "deals:latest", []);
      latest.unshift({ ...deal, verdict, history: history.slice(-30), notifiedAt: Date.now() });
      await env.DEALS_KV.put("deals:latest", JSON.stringify(latest.slice(0, 100)));

      await env.DEALS_KV.put(sentKey, JSON.stringify({
        price: deal.currentPrice,
        timestamp: Date.now(),
        title: deal.title,
        url: deal.url
      }));
      sent++;
    } catch (error) {
      errors++;
      console.error("Errore prodotto:", deal.title, error);
    }
  }

  const report = { ok: true, scanned: fetched.length, qualified: qualified.length, processed: deals.length, sent, skipped, errors, timestamp: new Date().toISOString() };
  await env.DEALS_KV.put("meta:last-run", JSON.stringify(report));
  return report;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ ok: true, service: "FogLabs Deal Radar", time: new Date().toISOString() });
    }

    // Dati in sola lettura per la dashboard: nessun segreto esposto.
    if (url.pathname === "/api/deals") {
      return json({
        deals: await readJson(env.DEALS_KV, "deals:latest", []),
        lastRun: await readJson(env.DEALS_KV, "meta:last-run", null)
      });
    }

    if (url.pathname === "/" || url.pathname.startsWith("/assets/")) {
      if (env.ASSETS) return env.ASSETS.fetch(request);
    }

    // Endpoint manuale protetto da token: utile per testare senza aspettare il Cron.
    if (url.pathname === "/run") {
      const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!env.MANUAL_RUN_TOKEN || token !== env.MANUAL_RUN_TOKEN) {
        return json({ ok: false, error: "Unauthorized" }, 401);
      }
      try {
        return json(await processDeals(env));
      } catch (error) {
        console.error(error);
        return json({ ok: false, error: "Run failed" }, 500);
      }
    }

    if (url.pathname === "/status") {
      const token = request.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
      if (!env.MANUAL_RUN_TOKEN || token !== env.MANUAL_RUN_TOKEN) {
        return json({ ok: false, error: "Unauthorized" }, 401);
      }
      return json(await readJson(env.DEALS_KV, "meta:last-run", { message: "Nessuna esecuzione ancora." }));
    }

    return json({ service: "FogLabs Deal Radar", endpoints: ["/health", "/run (Bearer token)", "/status (Bearer token)"] });
  },

  async scheduled(controller, env, ctx) {
    ctx.waitUntil(processDeals(env));
  }
};
