# FogLabs Deal Radar — ricerca web + AI (Cloudflare Pages)

## Flusso di ricerca aggiornato

L'utente inserisce una sola query naturale. Il backend normalizza la richiesta e interroga prima Purili, indice web indipendente con API pubblica senza API key. Viene eseguita una ricerca; una seconda formulazione viene inviata solo quando il primo batch restituisce meno di sei URL distinti. Le query sono sequenziali, non parallele.

Searchia è esclusivamente un fallback, chiamato una volta soltanto se Purili non restituisce risultati utilizzabili. L'endpoint documentato di Searchia è `POST https://www.searchia.com/api` e il servizio applica limiti per IP: non viene chiamato inutilmente dopo una ricerca Purili riuscita.

## Correzione degli HTTP 503

La build precedente inviava fino a sette richieste Purili contemporaneamente, causando HTTP 503. La nuova build: 

- limita la ricerca Purili a una query e, solo se necessario, una seconda query sequenziale;
- effettua un solo retry con attesa limitata per errori HTTP 5xx;
- non ripete gli errori HTTP 4xx;
- limita i recuperi diretti di pagine prodotto a quattro e i recuperi di contesto Purili a due;
- se il provider primario fallisce, segnala ricerca parziale o errore invece di dichiarare completato un flusso non riuscito.

## Prezzi e valutazioni

Il codice legge `Product/Offer` e `AggregateRating` da JSON-LD/Schema.org, microdata/meta tag, snippet e contesto indicizzato quando disponibili. Prezzi e valutazioni senza evidenza non vengono inventati. Sono ammessi soltanto prodotti con rating verificabile almeno 3,0/5.

Le richieste generiche come `asus rog` possono riferirsi a modelli differenti: l'app li può mostrare come candidati, ma non dichiara che siano lo stesso prodotto né incorona un vincitore unico. Per confrontare un modello specifico, inserire modello, variante e capacità.

Il prezzo più basso è quello trovato tra i risultati web idonei; non è una garanzia del minimo assoluto del mercato. Spedizione, disponibilità e condizione vanno controllate sul sito del venditore. Nessun CAPTCHA o sistema anti-bot viene aggirato.

## AI Horde

AI Horde riceve l'evidenza raccolta e produce il commento di confronto in modo asincrono. Se il job non viene accettato o completato, l'app dichiara esplicitamente che l'AI non è disponibile e visualizza il confronto automatico locale come fallback; non etichetta quel fallback come risposta AI.

## Integrazione Cloudflare Pages

- `public/deal-radar/index.html` -> directory pubblicata `public/deal-radar/`.
- `public/_routes.json` -> integra `/api/deal-radar/*` negli include esistenti senza cancellare altre route.
- `functions/api/deal-radar/` -> root del repository, fuori da `public/`.
- `lib/deal-radar-core.js` -> root del repository.
- Binding D1: `DB`.
- Secret: `APP_ENCRYPTION_KEY`.

Non sovrascrivere la homepage originale. Non creare `DASHBOARD_PASSWORD`; la dashboard non ha login interno.
