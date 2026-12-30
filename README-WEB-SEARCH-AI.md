# FogLabs Deal Radar — ricerca multi-sito + AI Horde

## Architettura richiesta

- La ricerca web è gestita dai motori di ricerca Purili e Searchia.
- Le query per gli 8 domini commerciali sono costruite dal codice con l'operatore `site:`. Non serve un secondo modello AI.
- AI Horde è l'unica IA: riceve i risultati filtrati e prepara il commento finale.

## Domini interrogati

`amazon.it`, `ebay.it`, `mediaworld.it`, `unieuro.it`, `euronics.it`, `aliexpress.com`, `idealo.it`, `trovaprezzi.it`. Il piano include inoltre una query generale e una query per alternative della stessa categoria.

## Motori

Purili Search API documenta l'operatore `site:`, l'endpoint `GET https://puri.li/api/search?q=...`, e una API Context per recuperare contenuto già indicizzato. Searchia dispone di un endpoint JSON pubblico `POST https://www.searchia.com/api`, senza API key ma con rate limit per IP.

Il codice esegue le query Purili in sequenza con pausa, retry limitato e circuit breaker per 5xx ripetuti. Searchia viene interrogato una sola volta come copertura aggiuntiva quando serve.

## Rating e prezzi

Il rating deve essere verificabile e almeno la soglia configurata (0–5, passi di 0,5). Prodotti senza voto verificabile o sotto soglia vengono esclusi. I prezzi devono essere presenti nelle evidenze; spedizione e disponibilità vanno verificate nella pagina del venditore.

## Cloudflare Pages

Sono necessari soltanto D1 binding `DB` e secret `APP_ENCRYPTION_KEY`. AI Horde è già preconfigurata con la chiave anonima pubblica. Non aggiungere il binding Workers AI `AI`.


## Aggiornamenti prezzi e notifiche

Non esiste un refresh automatico periodico. Le ricerche, i ricontrolli e gli eventuali invii Google Chat vengono eseguiti soltanto dopo un comando manuale nella dashboard. Il polling durante una sessione serve esclusivamente a leggere lo stato di un job AI Horde già avviato.


### Motori di ricerca e fallback aggiornati

1. **Purili**: primo indice; il circuito si apre al primo errore 404/429/5xx e le query restanti vengono saltate.
2. **Searchia**: una sola richiesta POST all'endpoint documentato `https://www.searchia.com/api` (host canonico con `www`). Non viene provato il dominio senza `www`.
3. **Bing RSS**: fallback pubblico senza API key, con una query generale e una mirata ai negozi. È una superficie pubblica non contrattuale e può cambiare o limitare le richieste.
4. **Firecrawl Search keyless**: fallback senza header Authorization e senza API key; la modalità keyless è gratuita ma ha limiti per IP al giorno. Un HTTP 429 non viene ripetuto.
AI Horde resta l'unica IA e analizza le pagine raccolte. Gli altri componenti sono motori di ricerca, non modelli AI. Nessun servizio pubblico keyless garantisce disponibilità continua; in caso di indisponibilità simultanea, l'app mostra i codici di errore invece di inventare risultati.


Nota della release: SearXNG pubblico è stato rimosso dal flusso per evitare istanze instabili e HTTP 429. La ricerca usa Purili, Searchia (solo host canonico www), Bing RSS e Firecrawl Search keyless; AI Horde resta l’unica IA.

Nota: SearXNG è stato rimosso dal codice di ricerca. Purili non viene riprovato automaticamente dopo un 503: la ricerca passa agli altri provider.


## Motori attivi in questa release

1. Purili: GET `https://puri.li/api/search?q=...`; una sola richiesta per query e circuito aperto su 503/429.
2. Searchia: POST `https://www.searchia.com/api` con body `{query,type:"web",page,country,safesearch}`; il codice usa esclusivamente l’host canonico `www`.
3. Bing RSS: GET `https://www.bing.com/search?q=...&format=rss`; superficie pubblica non contrattuale, senza chiave.
4. Firecrawl Search keyless: POST `https://api.firecrawl.dev/v2/search` senza Authorization; gratuito senza chiave ma con limiti per IP al giorno.

SearXNG è stato rimosso dal flusso. Non ci sono altre IA: AI Horde resta l’unica, usata dopo la raccolta dei risultati. Nessun motore pubblico garantisce disponibilità continua; se tutti falliscono, la dashboard mostra la diagnostica e non inventa risultati.
