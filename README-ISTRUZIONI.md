# FogLabs Deal Radar — Pages Complete No-Login Root Fix

Questa release completa corregge anche il 404 sulla root `https://<progetto>.pages.dev/` aggiungendo `public/index.html`, che apre la dashboard Deal Radar.

## Contenuto
- `public/index.html`: pagina iniziale/redirect verso `/deal-radar-app/`, evita il 404 sulla root.
- `public/deal-radar-app/index.html`: dashboard Macintosh senza login.
- `public/_routes.json`: limita le Pages Functions alle route API e al vecchio percorso `/deal-radar`.
- `functions/deal-radar/`: sostituisce la vecchia route amministratore con redirect verso `/deal-radar-app/`.
- `functions/api/deal-radar/`: API dell'app.
- `lib/deal-radar-core.js`: ricerca RSS/Atom, D1, provider AI e notifiche.
- `migrations/0001_init.sql`: schema D1 di riferimento.
- `scheduler/`: Worker separato opzionale per Cron.

## Integrazione nel repository Git collegato a Cloudflare Pages
1. Estrai lo ZIP.
2. Integra `functions/`, `lib/`, `migrations/` e `scheduler/` nella root del repository; non cancellare altre funzioni o librerie del sito.
3. Nel contenuto statico pubblicato, integra la cartella `public/` di questa release: in particolare `index.html`, `_routes.json` e `deal-radar-app/index.html`.
4. Se Pages pubblica direttamente `public`, imposta Build output directory a `public` e lascia il Build command vuoto oppure `exit 0` se la configurazione richiede un comando.
5. Se il progetto usa già una build che produce `dist`, `build` o un'altra cartella, NON cambiare la pipeline alla cieca: assicurati che la build copi in quella cartella i tre elementi statici sopra (`index.html`, `_routes.json`, `deal-radar-app/index.html`). La Functions directory deve restare alla root del progetto, come previsto da Pages.
6. Verifica Root directory: deve puntare alla cartella in cui si trovano `functions/` e la build del sito.
7. Fai commit/push sul branch di produzione e controlla che il deployment termini `Success`.

## URL dopo il deploy
- Root: `/` mostra una pagina di avvio e apre `/deal-radar-app/`.
- Vecchio URL: `/deal-radar/` reindirizza a `/deal-radar-app/`.
- Dashboard: `/deal-radar-app/`.
- API health: `/api/deal-radar/health`.

## Binding e secret Pages
- D1 binding: variabile `DB` collegata al database FogLabs Deal Radar già creato.
- Secret: `APP_ENCRYPTION_KEY` (chiave casuale di almeno 32 caratteri, usata per cifrare le credenziali salvate in D1).
- Non configurare `DASHBOARD_PASSWORD`: questa release non ha login interno.

## Verifiche
- Aprire `/`: non deve più restituire 404; deve aprire la dashboard.
- Aprire `/deal-radar/`: deve reindirizzare a `/deal-radar-app/`.
- Aprire `/api/deal-radar/health`: deve restituire JSON con `ok: true` e `database: connected` se il binding D1 funziona.

## Nota di sicurezza
Senza login interno, chiunque possa raggiungere la dashboard può cambiare le impostazioni. La cifratura a riposo protegge le credenziali memorizzate, ma non sostituisce un controllo di accesso per le funzioni di configurazione. Non salvare chiavi personali o webhook reali su un pannello pubblico senza una protezione aggiuntiva come Cloudflare Access.
