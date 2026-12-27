# FogLabs Deal Radar — ricerca web + AI (Cloudflare Pages)

## Cosa fa

L'app ha una sola casella di ricerca in alto. L'utente scrive una richiesta naturale, ad esempio:

`Trova un SSD Samsung 990 Pro da 2 TB al prezzo più basso possibile`

Il sistema:
1. Pulisce la frase dalle istruzioni conversazionali e conserva marca, modello, capacità e vincoli utili.
2. Espande la richiesta in ricerche web generali e ricerche mirate a Amazon, eBay, MediaWorld, Unieuro e AliExpress.
3. Interroga Searchia e Purili, indici web pubblici senza chiavi dei singoli negozi.
4. Legge snippet e, per i risultati migliori, cerca prezzo e rating nei metadati Product/Offer e AggregateRating delle pagine accessibili.
5. Esclude prodotti senza rating verificabile o con rating inferiore a 3,0/5.
6. Confronta modello e varianti, evita di incoronare accessori o articoli usati, e ordina i prodotti comparabili per prezzo crescente.
7. Passa le evidenze qualificate ad AI Horde per una valutazione in italiano. AI Horde può restare in coda perché la sua API pubblica è asincrona.

La ricerca è avviata dal pulsante `CERCA SUL WEB + AI` oppure premendo Invio nella casella. La casella è collocata immediatamente sotto il titolo, prima delle statistiche.

## Correzione del bug che bloccava la ricerca

Nella versione precedente il codice JavaScript leggeva `searchPollTimer` prima di dichiararlo. Il browser generava un `ReferenceError` prima della chiamata fetch, quindi il click non raggiungeva le API. Ora `searchPollTimer` e `activeSearchSession` sono inizializzati esplicitamente.

La UI è stata inoltre riorganizzata con il form di ricerca grande e visibile; il form gestisce sia click sia Invio.

## Motori web e comportamento dei limiti

- Searchia: `POST https://www.searchia.com/api`, `type=web`, `country=it`; nessuna API key, ma è rate-limited per IP.
- Purili: `GET https://puri.li/api/search?q=...`; API pubblica senza API key.
- I due motori vengono interrogati indipendentemente. Se Searchia risponde 429, l'app non ripete la chiamata Searchia; le richieste indipendenti a Purili possono comunque completarsi.
- Gli errori e il numero di risultati di ciascun motore vengono mostrati nel riepilogo della ricerca.

## Requisito minimo di rating

La valutazione deve essere numerica e verificabile, su scala 5, e almeno 3,0/5. La valutazione viene cercata in Schema.org AggregateRating/JSON-LD, microdata/meta tag, oppure in una dichiarazione esplicita dello snippet web. Se il sito non espone il dato, il prodotto viene escluso. Non si aggiungono stelle decorative e non si inventano rating.

Il numero di recensioni viene mostrato solo quando la fonte lo espone.

## Precisione dei prezzi

- I prezzi da dati Product/Offer strutturati sono classificati con confidenza alta.
- I prezzi da snippet sono classificati con confidenza bassa.
- Spedizione, disponibilità, coupon, garanzia e IVA non sempre sono leggibili: vengono indicati come da verificare.
- Il prezzo più basso è quello trovato tra i risultati idonei e confrontabili, non una garanzia del minimo assoluto del mercato.
- I marketplace appaiono soltanto se le loro pagine sono presenti negli indici web e accessibili. Non vengono aggirati CAPTCHA, login o protezioni anti-bot.

## Integrazione nel repository Pages `bug richard edition`

Integra i contenuti senza cancellare il resto del sito:

- `public/index.html` -> root della directory pubblicata. In questa versione apre `/deal-radar/`. Lo screenshot precedente mostrava un 404 sulla root; se in seguito ripristini una homepage diversa, conserva la tua homepage e apri la dashboard direttamente su `/deal-radar/`.
- `public/deal-radar/index.html` -> `public/deal-radar/index.html`.
- `public/_routes.json` -> directory di output pubblicata. Se esiste già, unisci `/api/deal-radar/*` alle route include senza eliminare le altre.
- `functions/api/deal-radar/` -> root del repository, fuori da `public/`.
- `lib/deal-radar-core.js` -> root del repository.
- `migrations/0001_init.sql` -> schema di riferimento; le tabelle sono create/aggiornate automaticamente dal codice.
- `scheduler/` -> Worker separato facoltativo per il Cron.

Elimina la vecchia cartella `functions/deal-radar/` se è ancora presente: era la route legacy che serviva `ACCESSO_AMMINISTRATORE`. NON eliminare `functions/api/deal-radar/`.

## Cloudflare Pages build

Se questo progetto pubblica direttamente `public/` e non ha un build step:
- Root directory: root del repository
- Build command: `exit 0` (o vuoto, se il pannello lo consente)
- Build output directory: `public`

Se `bug richard edition` usa già un framework che genera `dist` o `build`, mantieni il build esistente e copia i file statici in quella directory di output. La cartella `functions/` resta alla root del repository.

## Binding e secret

- D1 binding: `DB` -> database `foglabs-deal-radar`.
- Secret: `APP_ENCRYPTION_KEY` (almeno 32 caratteri casuali) per cifrare le API key dei provider e il webhook in D1.
- Non creare `DASHBOARD_PASSWORD`: questa versione non ha login interno.
- `AI` binding facoltativo solo per usare Cloudflare Workers AI come provider aggiuntivo.

## URL

- Root: `/` -> apre `/deal-radar/`.
- Dashboard: `/deal-radar/`.
- Health: `/api/deal-radar/health`.
- Config motore: `/api/deal-radar/search/config`.
- Ricerca: `POST /api/deal-radar/search` con `{ "query": "SSD Samsung 990 Pro 2 TB" }`.
- Stato analisi: `GET /api/deal-radar/search/session?id=<uuid>`.

## Test rapido

1. Apri la root del dominio Pages e verifica che entri in `/deal-radar/`.
2. Controlla che il box `CHE COSA VUOI TROVARE?` sia visibile sotto il titolo.
3. Scrivi `Trova un SSD Samsung 990 Pro da 2 TB al prezzo più basso possibile`.
4. Premi `CERCA SUL WEB + AI` o Invio.
5. Il riepilogo mostra Searchia/Purili e il numero di risultati per ciascuna fonte.
6. Se Searchia è rate-limited, viene segnalato; Purili può proseguire indipendentemente.
7. AI Horde può risultare `queued`; l'interfaccia interroga lo stato ogni 5 secondi per un tempo limitato.
8. Verifica `/api/deal-radar/health`: deve restituire `ok: true` e `database: connected`.

## Scheduler

La cartella `scheduler/` contiene un piccolo Worker separato che richiama `/api/deal-radar/cron/run`. Per attivarlo occorrono `PAGES_CRON_URL` e lo stesso `CRON_SECRET` sia sul Pages sia sullo scheduler. Non è necessario per usare la ricerca manuale.

## Sicurezza

La dashboard è senza login, come richiesto. `APP_ENCRYPTION_KEY` cifra i segreti in D1 ma non autentica gli utenti. Non inserire API key personali o webhook reali su un pannello pubblico senza proteggerlo con Cloudflare Access.


## Correzione ricerca e motori (build 26-12-2026)

- Purili è il motore primario: una query, con una seconda formulazione solo quando il primo batch ha meno di sei URL distinti. Le query sono sequenziali, non parallele.
- Un solo retry con attesa limitata e jitter per gli errori Purili HTTP 5xx; gli errori 4xx non vengono ripetuti.
- Searchia viene provato una sola volta soltanto se Purili non restituisce risultati utilizzabili. Un suo HTTP 404 non interferisce con ricerche già completate da Purili.
- Il numero di fetch diretti di pagine è limitato a quattro e i recuperi di contesto a due. Il contesto strutturato può contribuire all'estrazione di prezzo e rating.
- Se AI Horde/provider AI non completa l'analisi, il pannello dichiara il fallback locale, senza etichettarlo come analisi AI completata.
- Query generiche come `asus rog` non incoronano modelli diversi come se fossero lo stesso SKU.


## Motore di ricerca aggiornato

Purili è il motore primario e riceve al massimo due query in sequenza. Searchia è fallback soltanto quando Purili non restituisce risultati. Non vengono fatte sette richieste simultanee. Gli HTTP 5xx di Purili ricevono un solo retry con attesa; gli errori 4xx non vengono ripetuti.


## App installabile e favicon

La cartella `public/deal-radar/` include manifest PWA, service worker, favicon SVG/ICO, icone 192/512/maskable e apple-touch-icon. Dopo il deploy HTTPS, apri `/deal-radar/` e usa `INSTALLA APP` oppure il menu del browser. Su iPhone/iPad usa Safari > Condividi > Aggiungi alla schermata Home. Vedi `PWA-INSTALLAZIONE.txt`.
