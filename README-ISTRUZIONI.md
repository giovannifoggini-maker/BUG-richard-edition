# FogLabs Deal Radar — Pages Release (Search + Deploy Fix)

Questa integrazione è per il progetto Cloudflare Pages già collegato a Git (`bug richard edition`). Non sostituisce la homepage: aggiunge la dashboard sotto `/deal-radar/` e le API sotto `/api/deal-radar/*`.

## Contenuto

- `public/deal-radar/index.html`: dashboard Macintosh senza login interno.
- `public/_routes.json`: instrada alle Pages Functions solo le API Deal Radar.
- `functions/api/deal-radar/`: Pages Functions per le API.
- `lib/deal-radar-core.js`: D1, fonti RSS/Atom, ricerca live sulle fonti, parser prezzi, storico, provider AI, AI Horde, Workers AI, API compatibili OpenAI e Google Chat.
- `migrations/0001_init.sql`: schema D1 di riferimento (le tabelle sono anche create automaticamente dal codice).
- `scheduler/`: Worker separato opzionale per Cron ogni minuto.

## Ricerca: differenza tra archivio e fonti

- Il campo di testo filtra l'archivio già salvato in D1.
- Il pulsante `CERCA NELLE FONTI` esegue una ricerca live sugli URL RSS/Atom configurati e corrisponde a titolo, descrizione e negozio.
- `TESTA I FEED` indica per ogni feed se risponde, quanti articoli XML contiene e quanti hanno un prezzo leggibile.
- `AVVIA CONTROLLO` legge i feed configurati, aggiorna i prezzi in D1, applica parole chiave e sconto minimo, avvia l'analisi AI e tenta le notifiche.

Non viene fatto scraping HTML né aggirato alcun CAPTCHA. Senza feed configurati, la ricerca remota restituisce zero risultati. Non esiste un feed pubblico garantito per ogni negozio. eBay Browse API richiede credenziali OAuth e l'accesso in produzione è soggetto alle condizioni/approvazioni eBay; non viene dichiarata attiva senza configurazione.

## Inserimento nel repository esistente

Copia/unisci i percorsi qui sotto nella root del repository Pages:

- `public/deal-radar/` dentro la `public/` già esistente. Non sostituire `public/index.html`.
- `public/_routes.json` nel build output. Se ne esiste già uno, unisci il pattern `/api/deal-radar/*` ai pattern esistenti: non cancellare le route delle altre funzioni.
- `functions/api/deal-radar/` nella cartella `functions/` alla root.
- `lib/deal-radar-core.js` nella cartella `lib/` alla root.
- `migrations/0001_init.sql` nella cartella `migrations/` esistente; non sovrascrivere migrazioni omonime.
- Se esiste ancora `functions/deal-radar/` della vecchia schermata admin, rimuovi solo quella vecchia route dopo aver verificato che contenga la precedente app di login. Non cancellare altre Functions.

La cartella `functions/` deve stare alla root del progetto, non dentro `public/`.

## Build settings Cloudflare Pages

Per un sito statico che pubblica già la cartella `public`:
- Root directory: lascia la root attuale del repository.
- Build output directory: `public`.
- Build command: lascia vuoto se non serve un build step, oppure `exit 0` per un progetto statico senza compilazione.

ATTENZIONE: se il progetto attuale usa un comando di build (Vite, React, ecc.) o pubblica `dist`/`build`, non sostituire la configurazione funzionante. In quel caso copia `deal-radar/index.html` e `_routes.json` nella cartella che viene effettivamente pubblicata dal build, mantenendo `functions/` alla root.

Cloudflare Pages Git Integration avvia automaticamente un nuovo deployment dopo il push sul branch di produzione.

## Binding e secret

Pages > Settings > Functions:
- D1 binding variable: `DB`
- database: `foglabs-deal-radar`
- Secret: `APP_ENCRYPTION_KEY` (stringa casuale almeno 32 caratteri)
- Workers AI binding opzionale: `AI`

Non serve `DASHBOARD_PASSWORD`; non c'è login interno. La chiave `APP_ENCRYPTION_KEY` cifra i segreti salvati in D1, non protegge le impostazioni da altri visitatori: per un sito pubblico proteggi la dashboard con Cloudflare Access o non usare credenziali reali nel pannello pubblico.

Dopo le modifiche a binding o secret, pubblica un nuovo deployment.

## Test dopo il deploy

Aprire:
- `https://DOMINIO.pages.dev/deal-radar/`
- `https://DOMINIO.pages.dev/api/deal-radar/health`

La health deve restituire `ok: true` e `database: "connected"`.

Poi:
1. Apri FONTI & CHAT.
2. Inserisci almeno un URL feed RSS/Atom HTTPS pubblico e salva.
3. Premi TESTA I FEED.
4. Torna in PANORAMICA, inserisci un termine di almeno 2 caratteri e premi CERCA NELLE FONTI.
5. Usa AVVIA CONTROLLO per storicizzare e analizzare le offerte che hanno prezzo e sconto verificabili.

## Scheduler opzionale

Pages non esegue Cron direttamente. Per la scansione automatica usa `scheduler/index.js` come Worker separato.
- Imposta `PAGES_CRON_URL` su `https://DOMINIO.pages.dev/api/deal-radar/cron/run`.
- Crea lo stesso secret `CRON_SECRET` sia nello scheduler Worker sia in Pages.
- Aggiungi Cron Trigger `* * * * *` nello scheduler.

La scansione manuale resta disponibile senza scheduler.
