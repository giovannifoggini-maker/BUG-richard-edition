# FogLabs Deal Radar — Cloudflare Pages Complete Release

Questa è la versione completa dell'app Deal Radar da integrare nel repository Git già collegato al Pages `bug richard edition`.
Non contiene la homepage del sito esistente: aggiunge la dashboard sotto `/deal-radar/` per non sostituire `public/index.html`.

## Struttura inclusa

- `public/deal-radar/index.html` — dashboard Macintosh completa, senza login interno.
- `public/_routes.json` — limita l'invocazione Pages Functions alle API Deal Radar, evitando invocazioni sulle pagine statiche.
- `functions/api/deal-radar/` — Pages Functions per le API.
- `lib/deal-radar-core.js` — ricerca RSS/Atom, storico D1, provider AI, AI Horde, Workers AI, API compatibili OpenAI, Google Chat.
- `migrations/0001_init.sql` — schema D1 di riferimento. Le tabelle vengono anche inizializzate dal codice alla prima chiamata API.
- `scheduler/` — Worker Cron separato opzionale con configurazione.

## Installazione nel repository esistente

1. Estrai lo ZIP sul PC.
2. Apri la root del repository collegato a `bug richard edition`.
3. Unisci `public/deal-radar/` dentro la cartella `public/` già esistente. NON sostituire `public/index.html` o altri file del sito.
4. Aggiungi `functions/api/deal-radar/` nella cartella `functions/` alla root del repository.
5. Aggiungi `lib/deal-radar-core.js` nella cartella `lib/` alla root.
6. Copia `migrations/0001_init.sql` nella cartella `migrations/` esistente (se c'è già un file con lo stesso nome, non sovrascriverlo: confrontalo prima).
7. Elimina dal repository la vecchia cartella `functions/deal-radar/` se esiste. È la route che serviva la precedente dashboard col login e intercetta `/deal-radar` prima del file statico.
8. Integra `public/_routes.json`. Se il repository non aveva già altre Pages Functions, puoi usare il file incluso. Se aveva già altre Functions o un `_routes.json`, conserva i pattern esistenti e aggiungi `/api/deal-radar/*` all'array `include`.
9. Commit e push sul branch di produzione. Cloudflare Pages avvierà il deployment.

## Impostazioni Pages

In Workers & Pages > bug richard edition > Settings > Builds & deployments:
- Root directory: root del repository (vuoto se il repo stesso è root).
- Build command: vuoto oppure `exit 0` se Pages richiede un comando.
- Build output directory: `public`.

La cartella `public` è il build output. Cloudflare Pages non richiede una cartella `bin` né un eseguibile compilato per questa app statica.
La cartella `functions/` deve restare alla root del repository, NON dentro `public`.

## Binding e Secret

In Settings > Functions > D1 database bindings (o Bindings):
- Variable name: `DB`
- Database: il D1 creato in precedenza `foglabs-deal-radar`
- Environment: Production (e Preview solo se vuoi testare le preview)

In Settings > Variables and Secrets:
- Secret `APP_ENCRYPTION_KEY`: 32+ caratteri casuali. È solo la chiave di cifratura, non un login.

Se usi Cloudflare Workers AI, aggiungi anche il binding Workers AI con nome `AI`.
Non creare `DASHBOARD_PASSWORD`: non esiste login interno.
Dopo aver modificato binding/secrets, esegui un nuovo deployment.

## URL di test

- Dashboard: `https://IL-TUO-DOMINIO.pages.dev/deal-radar/`
- Health: `https://IL-TUO-DOMINIO.pages.dev/api/deal-radar/health`

La risposta health attesa contiene `ok: true` e `database: "connected"`.

## Funzioni

- Ricerca e filtro locale offerte già registrate.
- Ingest RSS/Atom HTTPS configurati dall'utente (max 5 feed; max 25 elementi per feed).
- Parole chiave, sconto minimo, massimo offerte per scansione.
- Storico prezzi D1 e grafico SVG.
- Provider preconfigurato AI Horde anonimo (`0000000000`), provider Workers AI e API compatibili OpenAI.
- Polling AI Horde asincrono nelle esecuzioni successive e fallback.
- Google Chat Cards v2 e grafico QuickChart.
- Scansione manuale dalla dashboard.

La ricerca remota legge feed RSS/Atom configurati: la barra di ricerca filtra i prodotti già salvati. Non esegue scraping HTML e non cerca autonomamente nei cataloghi Amazon/eBay/MediaWorld/Unieuro senza feed o API ufficiali.

## Cron automatico opzionale

Pages Functions non ha Cron Trigger. Per la scansione automatica usa il Worker in `scheduler/`:
1. Crea un Worker separato, usando `scheduler/index.js`.
2. Imposta `PAGES_CRON_URL` all'URL completo `https://IL-TUO-DOMINIO.pages.dev/api/deal-radar/cron/run`.
3. Crea il Secret `CRON_SECRET` sul Worker scheduler.
4. Crea lo stesso Secret `CRON_SECRET` sul progetto Pages `bug richard edition`.
5. Configura sullo scheduler Cron Trigger `* * * * *`.

Senza scheduler, dashboard e scansione manuale funzionano comunque.

## Nota importante sul no-login

L'app non contiene account o login interno. Chiunque visiti la dashboard può cambiare feed, provider, webhook e avviare scansioni. Le chiavi sono cifrate in D1, ma il pannello di configurazione non è privato. Per uso personale su un sito pubblico, proteggi `/deal-radar/*` e `/api/deal-radar/*` con Cloudflare Access; questa protezione si configura fuori dall'app.
