# FogLabs Deal Radar — ricerca multi-sito + AI Horde

## Architettura richiesta

- La ricerca web è gestita dai motori di ricerca Purili e Searchia.
- Le query per gli 8 domini commerciali sono costruite dal codice con l'operatore `site:`. Non serve un secondo modello AI.
- AI Horde è l'unica IA: riceve i risultati filtrati e prepara il commento finale.

## Domini interrogati

`amazon.it`, `ebay.it`, `mediaworld.it`, `unieuro.it`, `euronics.it`, `aliexpress.com`, `idealo.it`, `trovaprezzi.it`. Il piano include inoltre una query generale e una query per alternative della stessa categoria.

## Motori di ricerca e fallback

1. **Purili**: indice web indipendente. Endpoint documentato `GET https://puri.li/api/search?q=...`; il piano invia query `site:` per i negozi, una alla volta.
2. **Searchia**: secondo indice. Endpoint documentato `POST https://www.searchia.com/api`; il codice prova soltanto le varianti documentate di hostname/percorso in caso di 404. Non ruota hostname per aggirare un 429.
3. **Firecrawl Search keyless**: terzo fallback, `POST https://api.firecrawl.dev/v2/search`, senza header Authorization e senza API key. Cerca nei domini retail configurati. L'accesso anonimo è gratuito ma limitato per IP e per giorno; può restituire 429. Non è una IA e non sostituisce AI Horde.

Se Purili risponde 5xx, il codice effettua un solo retry con backoff e poi apre il circuit breaker, saltando le query restanti invece di inviare altre richieste a un indice indisponibile. Se Searchia fallisce o i risultati sono pochi, prova Firecrawl. Nessun errore 429 viene aggirato.

Tutti e tre i servizi sono motori di ricerca; **AI Horde rimane l'unica IA** e riceve le evidenze dopo la raccolta.

## Rating e prezzi

Il rating deve essere verificabile e almeno 3/5. Prodotti senza voto verificabile o sotto soglia vengono esclusi. I prezzi devono essere presenti nelle evidenze; spedizione e disponibilità vanno verificate nella pagina del venditore.

## Cloudflare Pages

Sono necessari soltanto D1 binding `DB` e secret `APP_ENCRYPTION_KEY`. AI Horde è già preconfigurata con la chiave anonima pubblica. Non aggiungere il binding Workers AI `AI`.


## Aggiornamenti prezzi e notifiche

Non esiste un refresh automatico periodico. Le ricerche, i ricontrolli e gli eventuali invii Google Chat vengono eseguiti soltanto dopo un comando manuale nella dashboard. Il polling durante una sessione serve esclusivamente a leggere lo stato di un job AI Horde già avviato.


## Diagnostica degli errori 503/404

- `Purili HTTP 503`: il servizio dell'indice Purili non è disponibile in quel momento. Dopo un retry limitato, si passa al fallback.
- `Searchia HTTP 404`: vengono provate le varianti documentate `/api/`, `/api`, su `www.searchia.com` e sul dominio senza `www`; se tutte restituiscono 404, si passa al fallback successivo.
- `Firecrawl HTTP 429`: limite anonimo giornaliero/per IP raggiunto. Il sistema non ritenta rapidamente e mostra l'errore nel report.
- Se tutti i motori falliscono, la ricerca restituisce un errore esplicito; non dichiara falsamente che la ricerca sia completata.

Per dettagli aggiornati: documentazione Purili `https://puri.li/developer/documentation`, API Searchia `https://www.searchia.com/api/`, Search Firecrawl `https://docs.firecrawl.dev/features/search`.
