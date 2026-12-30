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


### Fallback SearXNG

Se Purili è indisponibile (5xx) e Searchia non risponde (404/5xx), il backend usa fino a due istanze SearXNG pubbliche che supportano il formato JSON. L'API usa `GET /search?q=...&format=json`. Alcune istanze disabilitano JSON e rispondono 403; in quel caso il sistema prova l'istanza successiva. Se un'istanza risponde 429, non vengono ruotate altre istanze per aggirare il limite.

SearXNG è un motore di ricerca aggregato, non un modello AI. AI Horde resta l'unica IA. La lista delle istanze pubbliche è soggetta a variazioni; consultare https://searx.space/ per lo stato aggiornato.
