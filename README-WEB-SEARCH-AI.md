# FogLabs Deal Radar — ricerca web + AI (Cloudflare Pages)

Questa versione è un motore di ricerca prodotti, non soltanto un lettore RSS: l'utente inserisce marca/modello e il backend interroga due indici web pubblici, recupera i risultati, prova a leggere i prezzi EUR dalle pagine prodotto e classifica i match. AI Horde riceve titoli, snippet, prezzi, condizioni e, quando disponibile, contesto delle pagine per scrivere il confronto.

## Flusso di ricerca

1. Searchia Web API viene interrogata senza API key (`POST https://www.searchia.com/api`, `type=web`, `country=it`).
2. Purili Search API viene usata come copertura secondaria (`GET https://puri.li/api/search?q=...`) e come fallback se Searchia non è disponibile. Se Searchia risponde HTTP 429, l'app rispetta il limite e non cerca di aggirarlo con il secondo motore.
3. La richiesta viene espansa automaticamente in quattro intenti: prezzo in Italia, offerte online, principali negozi e recensioni/valutazioni. Searchia viene interrogata una volta; Purili copre le varianti automaticamente. Se Searchia risponde HTTP 429, l'app rispetta il limite e non tenta di aggirarlo.
4. Fino a 10 pagine prodotto vengono controllate per prezzo EUR e valutazione strutturata; fino a 3 pagine possono avere contesto aggiuntivo recuperato dall'indice Purili (`/api/context`).
5. Filtro obbligatorio: un prodotto entra nei risultati solo se ha un rating verificabile >= 3,0/5. Rating assenti o inferiori vengono esclusi. Il comparatore verifica modello, numeri/capacità e varianti principali; accessori e articoli usati/ricondizionati non possono vincere.
6. I prezzi osservati vengono salvati in D1 per costruire uno storico dal primo rilevamento in poi.
7. AI Horde, già preconfigurata con la chiave anonima pubblica `0000000000`, analizza esclusivamente i prodotti che hanno superato il filtro rating >= 3/5. È asincrona: la classifica numerica appare prima, il commento può arrivare successivamente.

## Ricerca senza chiavi

Non servono `TAVILY_API_KEY`, `BRAVE_SEARCH_API_KEY` o una carta. Searchia è un endpoint pubblico senza chiave ma rate-limited per IP; Purili espone un indice indipendente con API pubblica senza autenticazione. Entrambi possono modificare disponibilità e limiti: l'app non tenta di bypassare gli HTTP 429.

La ricerca non garantisce di coprire ogni negozio o ogni prodotto. I motori web restituiscono pagine indicizzate, non un catalogo e-commerce completo. Amazon, eBay, AliExpress, MediaWorld, Unieuro e altri venditori appariranno soltanto quando le loro pagine sono presenti negli indici e accessibili. Per una copertura strutturata di un marketplace occorre aggiungere la sua API ufficiale e rispettarne i termini.

## Precisione dei prezzi

- Prezzi letti da JSON-LD Product/Offer o meta tag EUR sono segnalati come dati della pagina.
- Prezzi letti soltanto dallo snippet del motore hanno confidenza più bassa.
- Spedizione, coupon, disponibilità, garanzia e IVA non sempre sono leggibili: vengono indicati come da verificare.
- Il badge indica il più economico tra i risultati effettivamente trovati con corrispondenza sufficiente, non il prezzo minimo assoluto del mercato.
- Non vengono aggirati CAPTCHA, login, paywall o protezioni anti-bot.

## File da integrare nel repository Pages

- `public/deal-radar/index.html` nella cartella pubblicata `public/deal-radar/`.
- `public/_routes.json`: integra `/api/deal-radar/*` negli include esistenti, senza cancellare rotte usate dal sito.
- `functions/api/deal-radar/` nella cartella `functions/` alla root del repository.
- `lib/deal-radar-core.js` nella cartella `lib/` alla root.
- `migrations/0001_init.sql` come schema di riferimento; l'app crea le tabelle automaticamente.

Non sovrascrivere la homepage esistente `public/index.html`. Mantieni le impostazioni di build che già pubblicano il resto del sito; il percorso `/deal-radar/` serve la dashboard e `/api/deal-radar/*` le Pages Functions.

## Cloudflare Pages bindings/secrets

Obbligatori:
- Binding D1 `DB` al database `foglabs-deal-radar`.
- Secret `APP_ENCRYPTION_KEY` con almeno 32 caratteri casuali per cifrare le credenziali API e il webhook Google Chat salvati in D1.

Facoltativi:
- Binding Workers AI `AI`, se vuoi aggiungere un provider Workers AI.
- Variable `WEB_SEARCH_PROVIDER=purili` per usare solo Purili. Se assente, Searchia è primario e Purili è secondario/fallback.

La ricerca web keyless non richiede altri secrets.

## Endpoint

- `GET /api/deal-radar/health`
- `GET /api/deal-radar/search/config`
- `POST /api/deal-radar/search` con `{ "query": "marca modello capacità" }`
- `GET /api/deal-radar/search/session?id=<uuid>` per controllare AI Horde
- `GET /api/deal-radar/deals`
- `GET /api/deal-radar/status`
- `POST /api/deal-radar/feeds/check`
- `POST /api/deal-radar/run-now`

## Sicurezza

La dashboard non ha login interno, come richiesto. Le API che modificano provider, feed e webhook sono quindi raggiungibili dai visitatori della pagina same-origin: `APP_ENCRYPTION_KEY` cifra i dati in D1 ma non autentica gli utenti. Non salvare chiavi personali o webhook reali su un pannello pubblico senza una protezione esterna come Cloudflare Access.


## Flusso a casella unica e rating minimo

L'utente inserisce una sola descrizione nella casella di ricerca. Il backend genera automaticamente più query commerciali, interroga gli indici web pubblici senza chiedere API key dei singoli negozi e raccoglie le pagine candidate.

La valutazione minima è fissata a **3,0/5**. La casella è l'unico input richiesto: il backend produce automaticamente quattro query di ricerca commerciali e cerca negli indici web disponibili. Il rating viene accettato se rilevato da `AggregateRating` Schema.org/JSON-LD, microdata/meta tag rating oppure da una valutazione esplicita nello snippet del motore web. Il rating e la sua fonte sono mostrati sulla scheda prodotto. Prodotti senza una valutazione verificabile o sotto 3/5 vengono esclusi dai risultati e dall'analisi AI.

La presenza di rating non è garantita da ogni pagina. In assenza di dati verificabili l'app non inventa un voto: può restituire zero risultati, indicando quanti prodotti sono stati esclusi per rating mancante o insufficiente.

Lo storico D1 viene portato allo schema v4: aggiunge `rating_value`, `review_count` e `rating_source` alla tabella `products`. L'upgrade avviene automaticamente quando l'API viene chiamata.


## Regola rigida delle 3 stelle

Il backend restituisce in `results` solo prodotti per cui è stato trovato un rating numerico fra 3,0 e 5,0 su scala 5 e una fonte esplicita del rating. Se non ci sono dati sufficienti, il prodotto non compare nel risultato. Per questo alcune ricerche possono restituire zero prodotti: è intenzionale, non un voto inventato.

Le valutazioni possono essere lette da Schema.org AggregateRating/JSON-LD, microdata/meta tag, o da uno snippet di ricerca che dichiari esplicitamente un valore su 5. Ogni scheda mostra il valore e la provenienza del dato. Il conteggio delle recensioni viene mostrato solo quando il sito lo espone.
