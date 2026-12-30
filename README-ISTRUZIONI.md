# FogLabs Deal Radar — Cloudflare Pages, ricerca multi-sito + AI Horde

## Cosa fa

La dashboard ha una sola casella di ricerca. Scrivi un prodotto, per esempio `Samsung 990 Pro 2 TB`, e premi **CERCA PREZZI + AI**. Il sistema esegue ricerche web distinte su più negozi e comparatori, raccoglie le pagine indicizzate, verifica prezzo e valutazione, ordina le offerte idonee e invia le evidenze ad **AI Horde**, che è l'unica IA dell'app.

## Nessuna IA aggiuntiva

Questa versione NON usa Cloudflare Workers AI, OpenAI, Gemini o altri modelli per pianificare le query. Non aggiungere alcun binding `AI` e non configurare altri provider. Le ricerche multi-sito sono costruite direttamente dal codice con query `site:` e ricerche generali/categoria. AI Horde interviene soltanto dopo la raccolta per valutare i risultati.

## Siti e motori consultati

L'indice Purili riceve query dedicate a:

- Amazon Italia — `amazon.it`
- eBay Italia — `ebay.it`
- MediaWorld — `mediaworld.it`
- Unieuro — `unieuro.it`
- Euronics — `euronics.it`
- AliExpress — `aliexpress.com`
- Idealo — `idealo.it`
- Trovaprezzi — `trovaprezzi.it`

Il piano comprende anche una query generale e una query per alternative della stessa categoria, quando la categoria può essere identificata. Searchia viene usato come secondo indice web indipendente quando la copertura Purili è bassa o il servizio non risponde.

Questi sono indici web pubblici: `site:negozio` restringe la ricerca alle pagine indicizzate di quel dominio, ma non garantisce che ogni prodotto o ogni pagina del negozio sia presente nell'indice. Non si effettuano login, scraping aggressivo, bypass CAPTCHA o chiamate alle API private dei negozi. Non servono chiavi API Amazon, eBay, MediaWorld, Unieuro o AliExpress.

## Limiti dei motori pubblici

- Purili viene interrogato in sequenza, con una pausa tra le richieste, retry limitati e circuito di protezione dopo errori 5xx ripetuti.
- Searchia viene interrogato al massimo una volta per ricerca, perché il suo endpoint pubblico può applicare rate limit per IP.
- Il riepilogo distingue i domini tentati dai domini che hanno effettivamente restituito risultati.
- Se un motore risponde 404, 429 o 503, l'app mostra l'errore e continua solo con gli altri servizi disponibili. Non dichiara una ricerca completa quando le fonti non hanno risposto.

## Filtro recensioni e ordinamento

Un prodotto entra nella classifica soltanto se:

1. Il suo rating è esposto da una fonte verificabile (per esempio Schema.org AggregateRating, microdata o meta tag del prodotto).
2. Il rating è pari o superiore alla soglia configurata nelle impostazioni (0–5, a passi di 0,5). A 0 resta obbligatoria una valutazione verificabile.
3. È possibile identificare il prodotto e classificare la corrispondenza con la ricerca.

I prodotti senza rating verificabile o sotto la soglia configurata vengono esclusi. Le stelle non vengono inventate. I modelli esatti sono separati dalle alternative correlate, così non si confronta un prodotto di categoria o capacità diversa come se fosse lo stesso.

I risultati con prezzo numerico verificato sono ordinati dal più economico. Il prezzo indicato è il più basso trovato fra le pagine indicizzate e consultabili, non una garanzia del minimo assoluto di tutto il mercato. Spedizione, disponibilità, coupon, IVA e prezzo finale vanno ricontrollati sul venditore.

## AI Horde: unica IA

AI Horde è già preconfigurata con endpoint pubblico `https://aihorde.net/api` e chiave anonima `0000000000`. È possibile aggiungere una propria chiave AI Horde dalla configurazione, ma non è obbligatorio. L'uso anonimo può avere code lunghe e priorità ridotta; se Horde non completa l'analisi, l'app mostra un riepilogo locale prudente. Nessun'altra IA viene chiamata come fallback.

## Configurazione Cloudflare Pages

Configurazione richiesta:

- Pages project: `bug richard edition`.
- D1 binding: nome esatto `DB`, collegato al database `foglabs-deal-radar`.
- Secret: `APP_ENCRYPTION_KEY`, stringa casuale di almeno 32 caratteri, usata per cifrare webhook e credenziali salvate in D1.
- Nessun binding Workers AI `AI`.
- Configura il Secret `DASHBOARD_PASSWORD` per proteggere la dashboard.

La prima richiesta API inizializza/aggiorna lo schema D1. Lo schema D1 v8 conserva l’ultimo prezzo corrente e le valutazioni; la tabella legacy `price_history` resta per compatibilità ma non viene letta o aggiornata. Le notifiche sono deduplicate per prodotto, non per prezzo. AI Horde resta l’unico provider AI supportato.

## Struttura da integrare nel repository

Integra i contenuti senza cancellare il resto del sito:

- `public/index.html`: root del sito; conserva la homepage già esistente se è diversa.
- `public/deal-radar/`: dashboard, PWA, favicon e service worker.
- `public/_routes.json`: deve trovarsi nella directory di output pubblicata; se esiste già, unisci le regole `/api/deal-radar/*` mantenendo le altre.
- `functions/api/deal-radar/`: Pages Functions, nella root del repository e fuori dalla directory `public`.
- `lib/deal-radar-core.js`: motore e API.
- `migrations/0001_init.sql`: schema di riferimento; il codice esegue anche le migrazioni automatiche.
- `tests/`: test automatici del piano multi-sito, limiti dei provider e valutazione prodotto.

Non lasciare la vecchia route `functions/deal-radar/` che mostrava `ACCESSO_AMMINISTRATORE`; la dashboard statica viene servita da `public/deal-radar/`.

## Build Pages

Se il progetto pubblica direttamente `public/` e non ha un build step:

- Root directory: root del repository.
- Build command: `exit 0` (solo se il progetto non usa già una build).
- Build output directory: `public`.

Se il sito esistente usa già un framework che genera `dist` o `build`, mantieni il build attuale e copia i file statici nelle directory di output corrette. Le Pages Functions devono restare nella posizione prevista da Cloudflare per la root del progetto.

## URL

- Dashboard: `/deal-radar/`.
- Health: `/api/deal-radar/health`.
- Config motori: `/api/deal-radar/search/config`.
- Ricerca: `POST /api/deal-radar/search` con `{ "query": "Samsung 990 Pro 2 TB" }`.
- Stato analisi AI Horde: `GET /api/deal-radar/search/session?id=<uuid>`.

Il config endpoint deve indicare `aiPlannerEnabled: false`: è corretto, significa che non è attivo un secondo modello per creare le query. AI Horde rimane l'unica IA di analisi.

## Test

Da ambiente Node.js esegui `node --test tests/web-search.test.js`. I test simulano gli indici web: verificano che vengano costruite query per gli otto domini, che le richieste siano sequenziali, che gli errori 503 aprano il circuito di protezione, che Searchia sia usato come fallback e che il rating minimo sia rispettato. I test non certificano la disponibilità live dei motori.

## Sicurezza

La dashboard richiede una password impostata nel Secret Cloudflare `DASHBOARD_PASSWORD`. Le sessioni durano 8 ore e usano cookie HttpOnly, Secure e SameSite=Strict firmati con `APP_ENCRYPTION_KEY`. I tentativi errati sono limitati tramite D1 `login_throttle`.




## Modalità operativa: solo manuale

Non è configurato alcun Cron Trigger, scheduler o refresh periodico dei prezzi. La ricerca web e il pulsante **AVVIA CONTROLLO MANUALE** partono solo quando l'utente li attiva. Il controllo manuale consulta i feed configurati, aggiorna soltanto l'ultimo prezzo corrente per prodotto e invia una sola notifica per prodotto a Google Chat quando trova un'offerta idonea.

La dashboard esegue soltanto il polling temporaneo necessario a completare una ricerca/analisi AI Horde asincrona già avviata dall'utente; questo non avvia nuove ricerche né ricontrolli in background. Il clock nell'interfaccia si aggiorna solo per mostrare l'ora.

Non configurare `CRON_SECRET`, non creare un Worker scheduler e non aggiungere Cron Triggers.


## Accesso alla dashboard (reintrodotto)

In Cloudflare Pages → `bug richard edition` → Settings → Variables and Secrets → Production, crea il Secret `DASHBOARD_PASSWORD` con una password lunga almeno 12 caratteri. Mantieni `APP_ENCRYPTION_KEY` (almeno 32 caratteri): viene usata anche per firmare le sessioni, senza sostituire la chiave di cifratura D1. Dopo aver salvato il Secret, esegui un nuovo deployment.

La pagina `/deal-radar/` mostra un login Macintosh. Le API applicative richiedono una sessione valida. `/api/deal-radar/auth/status`, `/auth/login`, `/auth/logout` e `/health` sono gli endpoint pubblici necessari alla gestione dell'accesso. Il cookie è HttpOnly, Secure, SameSite=Strict e scade dopo 8 ore. Dopo 5 tentativi errati l'indirizzo IP viene temporaneamente bloccato tramite D1.


## Recupero ricerca web

La ricerca usa Purili, Searchia (solo host canonico `https://www.searchia.com/api`), Bing RSS pubblico e Firecrawl Search keyless. AI Horde è l’unica IA. Bing RSS è una superficie pubblica senza SLA; Firecrawl keyless non richiede chiave ma ha limiti giornalieri per IP. Nessun provider viene bombardato dopo un 429/503.

Le query vengono inviate soltanto ai provider sopra elencati. Evita di inserire dati personali nelle ricerche; i motori pubblici possono applicare limiti o cambiare disponibilità.


## Soglia stelle configurabile e prezzi correnti

Nelle impostazioni della dashboard trovi il cursore `VALUTAZIONE MINIMA PRODOTTO`, da 0 a 5 con passi di 0,5. La soglia viene salvata in D1 (`app_settings.min_rating`) e applicata a ricerca web, archivio, scansione manuale e notifiche Google Chat. Anche con soglia 0, i prodotti senza una valutazione verificabile restano esclusi.

Questa versione confronta esclusivamente i prezzi correnti trovati nella singola ricerca o controllo manuale. Non conserva serie temporali, non confronta vecchi e nuovi prezzi, non calcola sconti, non mostra grafici storici e non invia avvisi in caso di variazione. D1 conserva solo l’ultimo prezzo noto per prodotto. Le colonne e la tabella legacy `price_history` restano per compatibilità con il database precedente, ma non vengono lette o aggiornate.


## Recupero ricerca web (release aggiornata)

La ricerca usa Purili, Searchia (solo host canonico www.searchia.com/api), Bing RSS pubblico e Firecrawl Search keyless. Bing RSS è una superficie pubblica non contrattuale; Firecrawl keyless ha limiti giornalieri per IP. I codici 429/503 vengono rispettati senza raffiche di richieste. AI Horde resta l’unica IA.




## Ricerca web aggiornata

Ordine: Purili → Searchia (`www.searchia.com/api`) → Bing RSS → Firecrawl Search keyless. Il provider SearXNG è stato rimosso. Purili non ripete richieste dopo un errore 503; Searchia viene chiamato una volta al suo endpoint documentato; Bing RSS usa un feed di ricerca pubblico; Firecrawl keyless non invia header Authorization e rispetta i limiti giornalieri per IP. AI Horde resta l’unica IA.
