# FOGLABS · PRICEPULSE RICHARD EDITION 3.6.0

**Mac-inspired lime/black intelligence dashboard + real price history chart + live scanner + Google Search/Shopping via SerpApi + public AI Horde + Telegram and bot webhooks.**

PricePulse does not preload sample products. The feed starts empty and only receives cases created from live marketplace pages or an explicitly configured real provider.

## Richard Edition 3.6.0 · live search and AI Horde integration

- Black macOS-inspired interface with deep, slow-moving lime/green ambient shading, translucent panels and a compact icon rail.
- Pill navigation for Dashboard, Scanner, Watchlist and API & Bot; the original sidebar controls remain available.
- Dashboard chart is generated only from actual local price observations saved by scans. It never creates placeholder or demo points; one observation is shown as insufficient for a trend line.
- Threshold, last scan and open anomaly snapshots reflect the current local settings and scan history.
- FogLabs favicon (SVG/PNG/ICO), app icon, web manifest and refreshed brand mark are included.
- SerpApi key can be remembered on this browser only after enabling “Ricorda API su questo browser” and pressing “Salva e ricorda”. The browser-local key is restored on the next visit.
- Product detail now contains its own price-history chart and observed min/average/max values. The dashboard history selector also lists every product with real observations.
- Every valid real Google Shopping offer is recorded in local history, including normal offers; the main feed still displays only anomalies.
- Price comparisons now use the median price per distinct store across the full matched group, reducing false flags when one store is unusually expensive. Direct URL comparisons require at least three distinct stores; Google Shopping comparisons require at least two.
- Existing provider alerts are refreshed: resolved cases leave the active feed, and Telegram/webhook notifications can be sent again when an already-known listing becomes a price anomaly or its actual price drops further.
- Existing scanner, provider search, Telegram alerts, webhook integration, watchlist, filters and scam-description checks are retained.

## What the app supports

- **Direct live page reader (no commercial API key required):** up to five user-supplied HTTPS product links per scan from Amazon.it, eBay.it, AliExpress, Temu, MediaWorld and Unieuro.
- Extracts product fields exposed by public product metadata: title, price, currency, description, seller, availability, image, rating/reviews and structured shipping cost where available.
- Compares matching listings using product SKU/GTIN/MPN or normalized title and the same currency. If there are insufficient peers, it may use a recent local observation for the same product. Without a reliable reference it does not invent a market price.
- Scans available description text for warning signs: off-platform payments, bank transfers, gift cards/crypto, deposits, attempts to move the conversation to messaging apps, counterfeit language, unclear returns/warranty and artificial urgency.
- Keeps watchlist, price history and detection rules in browser LocalStorage.
- **Optional SerpApi Google Search connector:** real Google organic web results with titles, snippets, source URLs and dates where Google exposes them. These results remain separate from verified price data.
- **Optional SerpApi Google Shopping connector:** real product-offer search through the same SerpApi key. Only comparable listings with a meaningful reference can become price anomaly cases; ordinary products are not added to the main anomaly feed.
- **Public AI Horde assistant:** reads the live list of online chat models and sends an analysis request through the official OpenAI-compatible public chat front. It uses the public anonymous key by default; `HORDE_API_KEY` is optional.
- **Optional Telegram bot:** sends price-anomaly alerts after scans, with duplicate suppression.
- **Optional custom JSON bot webhook:** sends the same event format to an HTTPS endpoint that you control. Supports an optional Bearer token.

## Credential handling

### SerpApi key remembered on this browser

Open **Integrazioni API & Bot**, paste your key, enable **Ricorda API su questo browser**, then press **Salva e ricorda**. The key is stored in this browser profile's LocalStorage and automatically restored on later visits on the same device/browser profile. Press **Pulisci** to remove it. This is intentionally opt-in. LocalStorage is not encrypted and any script executing on the same site origin could read it; use this convenience only on a personal, trusted device. The key is not included in the exported PricePulse data file.

If you do not enable the remember checkbox, the key remains only in the open page's memory for the current session. For stronger protection on a public deployment, configure `SERPAPI_API_KEY` as an encrypted Cloudflare Pages Secret instead, so the browser never stores or sends the key.

### Server-side alternative

For production use on a device you do not fully trust, configure `SERPAPI_API_KEY` as an encrypted Cloudflare Pages Secret. If the UI key field is empty, the server Secret is used as a fallback. Telegram and webhook credentials remain server-side Secrets only; they are never requested in the public HTML page.

In Cloudflare Pages open **Workers & Pages → your Pages project → Settings → Variables and Secrets** and add any server-side values below as encrypted **Secrets** in the Production environment. Save and redeploy after changing them.

| Secret name | Required for | Description |
|---|---|---|
| `SERPAPI_API_KEY` | Google Search and Google Shopping | Optional server-side fallback if you do not enter a key in the app. |
| `HORDE_API_KEY` | AI Horde chat | Optional registered AI Horde key. When absent or empty, PricePulse uses the public anonymous key `0000000000`. |
| `TELEGRAM_BOT_TOKEN` | Telegram | Token created for your Telegram bot. Optional. |
| `TELEGRAM_CHAT_ID` | Telegram | Numeric destination chat ID. Optional. |
| `BOT_WEBHOOK_URL` | Generic bot | Your HTTPS JSON webhook endpoint. Optional. |
| `BOT_WEBHOOK_TOKEN` | Generic bot | Optional Bearer token sent to the webhook. Also usable as a signing secret fallback. |
| `PRICEPULSE_SIGNING_SECRET` | Proof signatures | Recommended random secret used to sign scanned listing data for bot notification validation. |

Do not use the example names as literal values. Never share real keys or bot tokens in chat or screenshots.

## SerpApi / Google Search and Shopping

1. Obtain a SerpApi API key from the provider dashboard.
2. Publish the entire project on **Cloudflare Pages** (not GitHub Pages) so the `/api/providers/serpapi/search` Function is available.
3. Open PricePulse → **Integrazioni API & Bot** and paste the key into **La tua API key SerpApi**. The key can be used only for the current session, explicitly remembered in this browser, or configured as the encrypted Cloudflare Secret `SERPAPI_API_KEY`.
4. Use **Ricerca web reale** for ordinary Google organic results (titles, source URLs, snippets and publication dates when exposed by Google). These are research sources, not verified prices.
5. Use **Confronta offerte prodotto** for Google Shopping. The result area reports how many real offers were returned, how many were comparable, and whether any verified anomaly crossed the configured threshold. Ordinary products are not added to the main anomaly feed.
6. If the search returns HTTP 404, publish the full repository with `functions/` at the project root and `public/` as the Pages output directory. HTTP 503 means the key is missing or the provider is unavailable; HTTP 429 usually means the provider quota/limit was reached.

The backend calls SerpApi's `google` engine for organic results and `google_shopping` for product offers, both with `gl=it` and `hl=it`. Shopping comparisons use matching Google product identifiers and an exact normalized-title fallback; unrelated or insufficiently matched listings do not become price-error alerts. SerpApi is a third-party provider: its plans, monthly quota, terms and possible charges are set by SerpApi and may change. The direct page scanner continues to work if the SerpApi key is missing or its quota is exhausted.

## AI Horde public API / assistant

- PricePulse calls the public OpenAI-compatible chat front at `https://oai.aihorde.net/v1` through two Cloudflare Functions: `GET /api/providers/aihorde/models` and `POST /api/providers/aihorde/chat`.
- The model list is live: only models with online chat workers are shown. Worker availability, model context limits and queue length can change at any time.
- No account or API key is required for public anonymous mode. When `HORDE_API_KEY` is absent, the backend sends the documented anonymous key `0000000000`.
- Anonymous requests have lower queue priority and share a common anonymous queue/limit. Responses can therefore be slower, queued, or temporarily rejected with HTTP 429. Refresh the model list and retry, or select a different online model.
- A personal key is optional. Configure it as an encrypted Cloudflare Pages Secret named `HORDE_API_KEY`; do not put it in the frontend or commit it to Git.
- The AI assistant can include up to eight results from the latest Google organic search. It receives the titles, source URLs, dates and snippets to summarize them. It does not independently verify the pages and does not convert an AI-generated estimate into an actual observed price.

Official references: AI Horde's [OpenAI-compatible chat front](https://oai.aihorde.net/docs), [chat-completion guide](https://haidra-org.github.io/AI-Horde/how-to/send_chat_completions/) and [public model list](https://oai.aihorde.net/v1/models).

## Telegram bot

1. Create a bot with `@BotFather`, copy the token, open its private chat and send `/start`.
2. Obtain the numeric chat ID for the private conversation.
3. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as encrypted Cloudflare Pages Secrets.
4. Redeploy, open **Integrazioni API & Bot**, enable **Abilita notifiche prezzo**, then click **Invia messaggio di test**.
5. Price anomaly notifications are sent only when there is a trusted reference and a server-signed proof. Scam-only text flags do not trigger price-drop alerts.

## Generic bot webhook

This adapter supports a custom bot or automation endpoint that accepts `HTTPS POST` with JSON. Configure:

- `BOT_WEBHOOK_URL`: full HTTPS webhook URL (required for this integration).
- `BOT_WEBHOOK_TOKEN`: optional token sent as `Authorization: Bearer <token>`.
- `PRICEPULSE_SIGNING_SECRET`: recommended to sign data that the scanner actually read. If you have configured Telegram token or webhook token, those can serve as a fallback signing secret, but a separate `PRICEPULSE_SIGNING_SECRET` is better.

The test event and alert event use a JSON object with these fields:

```json
{
  "source": "FogLabs PricePulse",
  "event": "price.anomaly",
  "timestamp": "ISO-8601 timestamp",
  "text": "Human-readable alert text",
  "content": "Same text for chat/webhook adapters",
  "offers": [
    {
      "title": "Product title",
      "price": 123.45,
      "reference": 199.90,
      "discount": 38.25,
      "currency": "EUR",
      "store": "Marketplace",
      "seller": "Seller if exposed",
      "url": "https://...",
      "riskScore": 25
    }
  ]
}
```

The URL and offer fields above are event data, not example credentials. Your webhook endpoint must support HTTPS. Redirects are rejected. PricePulse limits test and notification requests and suppresses repeated identical offers for a short period.

## Cloudflare Pages deployment

1. Push the **entire project folder** to GitHub. Keep `functions/` and `public/` at the repository root; do not upload only `public/`.
2. In Cloudflare, choose **Workers & Pages → Create → Pages → Connect to Git** and select the repository.
3. Leave the build command empty and set the output directory to `public`.
4. Deploy. Pages detects the functions in `functions/api/*`; `public/_routes.json` keeps Functions limited to `/api/*`.
5. Add whichever Secrets you use, redeploy, then open the generated `*.pages.dev` URL.

GitHub Pages can host the static interface only; it cannot execute the included API Functions. Use Cloudflare Pages to enable the live scanner, provider and bot connections.

## Important limits

- Direct scanning is still manual: paste real listing URLs. The app does not discover every new listing on every marketplace automatically.
- Google organic search and Google Shopping require a SerpApi key (remembered on this browser, entered for the current session, or configured as a Cloudflare Secret). The provider may have usage quotas or costs.
- AI Horde works with the documented public anonymous key by default; the shared anonymous queue can be slow or temporarily full. A configured personal key may improve queue priority.
- Google Shopping result snippets are not full listing descriptions. For scam checks, use the direct page scanner where a supported marketplace link is available.
- Some stores block automatic page reading or omit structured metadata. PricePulse does not bypass CAPTCHAs/anti-bot controls and does not invent missing fields.
- A price anomaly requires a comparable reference. A shop's struck-through “old price” alone is not treated as proof of a pricing error.
- Scam indicators are heuristic warnings, not a guarantee or a definitive accusation. Verify seller identity, return policy and payment protections directly on the marketplace.
- Notifications are sent after scans started while the page is open. This build does not perform background or scheduled scans after the browser is closed.

## Local development and tests

Opening `index.html` directly is only a static UI preview; searches cannot run from `file://`. API routes require the Cloudflare Pages runtime; use `npx wrangler pages dev public` from the project root for local Pages Functions testing. Add local secrets in a `.dev.vars` file (never commit it):

```dotenv
SERPAPI_API_KEY="your-serpapi-key"
# Optional. Leave empty to use AI Horde public anonymous access.
HORDE_API_KEY=""
TELEGRAM_BOT_TOKEN="your-telegram-bot-token"
TELEGRAM_CHAT_ID="your-chat-id"
BOT_WEBHOOK_URL="https://your-webhook.example/pricepulse"
BOT_WEBHOOK_TOKEN="optional-bearer-token"
PRICEPULSE_SIGNING_SECRET="use-a-long-random-secret"
```

Requirements for included smoke tests: Node.js 18+; no npm packages are needed.

```bash
npm test
```

## Project structure

```text
pricepulse/
├── index.html
├── public/
│   ├── index.html
│   ├── _routes.json
│   └── .nojekyll
├── functions/
│   ├── api/inspect.js
│   ├── api/integrations/status.js
│   ├── api/providers/serpapi/search.js
│   ├── api/providers/aihorde/models.js
│   ├── api/providers/aihorde/chat.js
│   ├── api/telegram/
│   ├── api/bot/webhook/
│   └── _shared/
├── tests/parser-smoke.mjs
├── TELEGRAM_SETUP_IT.md
├── .gitignore
├── package.json
└── README.md
```
