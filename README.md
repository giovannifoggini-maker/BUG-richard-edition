# FogLabs Deal Radar

Worker serverless che raccoglie offerte da feed RSS/XML autorizzati, conserva uno storico in Cloudflare KV, chiede un breve giudizio ad AI Horde e invia Cards v2 a Google Chat.

## Limiti e correttezza dei dati

- Non esegue scraping HTML, non risolve CAPTCHA e non aggira sistemi anti-bot.
- Accetta feed RSS/Atom pubblici inseriti in `RSS_FEEDS`.
- Il parser prova a ricavare due prezzi da titolo/descrizione; se non trova entrambi, non dichiara uno sconto. I feed hanno formati differenti: verificare i risultati delle fonti scelte.
- Lo storico è reale dal primo rilevamento in poi. Non è uno storico di mercato retroattivo.
- Cloudflare KV è eventualmente consistente: è adatto a questo prototipo, ma non è un database transazionale.
- AI Horde è asincrono e non garantisce una risposta entro pochi secondi. Il Worker esegue due controlli brevi e usa un testo prudente di fallback.
- QuickChart genera il grafico tramite URL esterno: il PNG è renderizzato da Google Chat, non archiviato in KV.

## Requisiti

Node.js 20+ e account Cloudflare con Workers e KV.

## Setup

1. `npm install`
2. Crea un namespace: `npx wrangler kv namespace create DEALS_KV`
3. Copia l'ID restituito in `wrangler.toml`, al posto di `INSERISCI_KV_NAMESPACE_ID`.
4. Configura i feed RSS pubblici nella variabile `RSS_FEEDS`, separati da virgola.
5. Crea un webhook incoming di Google Chat e salva l'URL come secret:
   `npx wrangler secret put GOOGLE_CHAT_WEBHOOK_URL`
6. Salva la chiave AI Horde:
   `npx wrangler secret put AI_HORDE_API_KEY`
   Se non hai una chiave, il codice usa la chiave anonima `0000000000`.
7. Imposta il token per gli endpoint manuali:
   `npx wrangler secret put MANUAL_RUN_TOKEN`
8. Pubblica: `npx wrangler deploy`

Il Cron `*/30 * * * *` esegue il Worker ogni 30 minuti (UTC). Le modifiche ai Cron possono richiedere alcuni minuti per propagarsi.

## Variabili

- `KEYWORDS`: parole separate da virgola. Se vuota, nessun filtro testuale.
- `MIN_DISCOUNT`: sconto minimo percentuale richiesto.
- `RSS_FEEDS`: URL RSS/Atom separati da virgola.
- `MAX_FEED_ITEMS`: massimo elementi letti per feed.
- `HISTORY_LIMIT`: campioni conservati per prodotto.
- `AI_HORDE_ENABLED`: `true` o `false`.
- `AI_HORDE_MODEL`: riservata per estensioni future; il modello non è forzato nella richiesta.

## Test

Avvio locale: `npm run dev`

In un altro terminale, simula il Cron:
`curl "http://localhost:8787/cdn-cgi/local/scheduled?cron=*/30+*+*+*+*"`

Oppure chiama `/run` con `Authorization: Bearer IL_TUO_TOKEN` dopo aver configurato `.dev.vars`.

## GitHub Actions

Crea i repository secrets:
- `CLOUDFLARE_API_TOKEN`: token Cloudflare con permesso Workers Scripts:Edit e accesso all'account corretto.
- `CLOUDFLARE_ACCOUNT_ID`: ID account Cloudflare.

Il push su `main` esegue il deploy. La configurazione `wrangler.toml` resta la fonte di verità per KV e Cron.

## Feed RSS

Usa esclusivamente URL di feed documentati dal sito/aggregatore o feed di ricerca che il servizio espone ufficialmente. Alcuni aggregatori cambiano o disabilitano i feed; verifica ogni URL nel browser e controlla che restituisca XML RSS/Atom.

Possibili punti di partenza:
- Pepper Italia / community offerte: https://www.pepper.it/
- Dealabs (Francia): https://www.dealabs.com/
- RSSHub (solo route pubbliche e consentite; servizio comunitario, non ufficiale): https://docs.rsshub.app/
- eBay: controlla nelle impostazioni/strumenti della ricerca se è disponibile l'esportazione RSS per la specifica ricerca e paese. L'interfaccia e la disponibilità possono cambiare.

Non presumere che Amazon, MediaWorld o Unieuro offrano un feed RSS ufficiale per ogni categoria. Se non esiste un feed autorizzato, non aggiungere endpoint inventati. Per eBay su scala maggiore, integrare in un secondo momento la Browse API ufficiale con credenziali sviluppatore e OAuth.

## Google Chat

Il webhook deve essere creato in uno spazio Google Chat tramite la gestione delle app/webhook dello spazio. Conserva l'URL come secret: chiunque lo possieda può pubblicare messaggi nello spazio.

## Struttura

- `src/index.js`: Worker, Cron, API manuali e orchestrazione.
- `src/sources.js`: fetch RSS, parsing e filtri.
- `src/aiHorde.js`: invio e polling AI Horde.
- `src/googleChat.js`: Cards v2 e URL QuickChart.
- `.github/workflows/deploy.yml`: CI/CD.


## Dashboard Macintosh pixel-inspired

La dashboard statica si trova in `public/index.html` ed è servita dal binding Assets di Cloudflare Workers.
Aggiunge una UI desktop retro-Mac, con texture pixel, finestre, statistiche, ricerca e filtri.
L'endpoint pubblico `/api/deals` espone soltanto le offerte salvate e l'ultimo report, senza token o segreti.
