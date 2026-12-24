# FogLabs Deal Radar — Cloudflare Edition

Versione single-Worker pensata per essere configurata dal Dashboard Cloudflare, senza Node.js, npm, GitHub o pipeline esterne.

## Cosa contiene

- Un solo script Worker in `src/index.js` (dashboard HTML + API nello stesso file).
- Database Cloudflare D1: prodotti, prezzi storici, provider AI, impostazioni, coda AI Horde, report.
- Slot AI Horde già preconfigurato con API pubblica anonima `0000000000`.
- Slot per Cloudflare Workers AI (richiede binding `AI`) e provider compatibili OpenAI (`/chat/completions`). Puoi aggiungere più slot e ordinarli con la priorità.
- API key e webhook cifrati con AES-GCM prima del salvataggio D1. La chiave di cifratura è derivata dal secret `DASHBOARD_PASSWORD`.
- Fallback tra provider attivi, ordinati per priorità.
- Configurazione di feed RSS/Atom, parole chiave, sconto minimo e webhook Google Chat dalla dashboard.
- Cron ogni minuto, compatibile con la granularità ordinaria dei Cron Triggers.

## Setup esclusivamente dal Dashboard Cloudflare

### 1. Crea il Worker

1. Apri Cloudflare Dashboard → **Workers & Pages**.
2. Seleziona **Create application** → **Start with Hello World**.
3. Dai il nome `foglabs-deal-radar` e crea il Worker.
4. Apri **Edit Code**.
5. Nel pacchetto apri `src/index.js`, copia tutto il contenuto e sostituisci lo script Hello World nell'editor.
6. Seleziona **Deploy**.

Il pannello HTML è già incorporato nel file Worker: non devi caricare una cartella `public` separata.

### 2. Crea D1 e collega il binding

1. In Cloudflare Dashboard apri **Storage & Databases → D1 SQL Database**.
2. Seleziona **Create database** e chiamalo `foglabs-deal-radar`.
3. Apri il Worker → **Settings → Bindings → Add binding**.
4. Scegli **D1 database**.
5. Imposta il variable name esattamente su `DB` e seleziona il database appena creato.
6. Salva e ridistribuisci se richiesto.

Le tabelle vengono create automaticamente dal Worker al primo accesso API. Non devi incollare SQL nella console D1.

### 3. Imposta la password amministratore

1. Apri Worker → **Settings → Variables and Secrets**.
2. Aggiungi una variabile di tipo **Secret**.
3. Nome: `DASHBOARD_PASSWORD`.
4. Valore: scegli una password lunga e non riutilizzata.
5. Salva e ridistribuisci il Worker.

Questa password protegge la dashboard e deriva la chiave AES-GCM usata per cifrare le credenziali salvate in D1. Non cambiarla dopo aver salvato API key e webhook, a meno che tu non sia pronto a reinserire tutte le credenziali.

### 4. Attiva il Cron

1. Apri Worker → **Settings → Triggers**.
2. Nella sezione **Cron Triggers** aggiungi `* * * * *`.
3. Salva.

Cloudflare Cron non esegue scansioni ogni 30 secondi: la granularità ordinaria è un minuto. L'analisi AI Horde è asincrona e viene controllata a intervalli successivi, senza tenere una singola esecuzione in attesa per molto tempo.

### 5. Facoltativo: binding Cloudflare Workers AI

Per usare anche il provider Cloudflare AI:

1. Apri Worker → **Settings → Bindings → Add binding**.
2. Seleziona **Workers AI** e usa il nome `AI`.
3. Salva il binding.
4. Dalla dashboard Deal Radar crea/attiva uno slot **Cloudflare Workers AI**, specificando il model ID disponibile nel tuo account.

AI Horde resta già configurata e non richiede questo binding.

### 6. Configura tutto dalla dashboard

Apri l'indirizzo `https://NOME-WORKER.ACCOUNT.workers.dev`.

1. Accedi con `DASHBOARD_PASSWORD`.
2. In **Provider IA**, AI Horde è già presente. Puoi aggiungere slot Cloudflare Workers AI o API compatibili OpenAI.
3. Imposta le priorità: 1 viene provato prima di 2, poi 3 e così via.
4. In **Fonti & Chat**, inserisci uno o più URL RSS/Atom HTTPS, uno per riga.
5. Imposta le parole chiave e la percentuale minima di sconto.
6. Incolla il webhook Google Chat (solo dominio `chat.googleapis.com`). Il valore viene cifrato in D1.
7. Premi **Avvia controllo** per un test manuale.

## Slot AI disponibili

- **AI Horde**: pubblico, già presente, chiave anonima `0000000000` se non viene aggiunta una chiave personale. Le richieste anonime hanno priorità bassa e possono ricevere HTTP 429 se la coda anonima è piena.
- **Cloudflare Workers AI**: usa il binding `AI`, nessuna API key da salvare nell'app. I model ID disponibili e gli eventuali limiti dipendono dall'account Cloudflare.
- **API compatibile OpenAI**: URL base HTTPS, model ID e API key opzionale/necessaria secondo il provider. Il Worker aggiunge `/chat/completions` se non è già presente.

I provider sincroni vengono provati in ordine di priorità. AI Horde usa invio asincrono e polling tra invocazioni Cron. Se il job fallisce o resta in coda oltre la finestra prevista, il sistema prova i provider sincroni successivi e infine usa un verdetto prudente basato sui dati.

## Note importanti sui prezzi

- Il Worker non aggira CAPTCHA né esegue scraping HTML aggressivo: usa solo feed RSS/Atom HTTPS inseriti dall'amministratore.
- Amazon, eBay, MediaWorld e Unieuro non garantiscono un feed universale per ogni ricerca. Inserisci solo feed realmente pubblici e autorizzati. Per fonti senza feed, in seguito si potrà aggiungere un connettore API ufficiale.
- Gli sconti sono filtrati solo quando il feed contiene un prezzo attuale e un prezzo precedente leggibili. Un prezzo dichiarato dal feed non prova da solo il minimo storico.
- Lo storico è effettivo dal primo rilevamento salvato da D1; non è ricostruito a ritroso.
- AI Horde valuta le offerte che il Worker ha trovato: non è un motore di ricerca prodotti autonomo.
- Le chiamate anonime AI Horde possono essere lente o rifiutate per saturazione. In tal caso viene tentato il fallback configurato.
- Il grafico PNG nei messaggi Google Chat usa QuickChart come renderer pubblico; il grafico della dashboard è generato localmente dal browser con i dati D1.

## Endpoint

- `/` dashboard Macintosh
- `/api/health` stato tecnico D1/Worker
- `/api/session` stato login
- `/api/providers` lettura/salvataggio provider (autenticato)
- `/api/providers/test` prova un provider (autenticato)
- `/api/chat/test` prova il webhook (autenticato)
- `/api/settings` lettura/salvataggio fonti e webhook (autenticato)
- `/api/deals` offerte e storico (autenticato)
- `/api/run-now` controllo manuale (autenticato)
- `/api/status` ultimo report (autenticato)

## Protezione delle credenziali

Le API key dei provider e il webhook Google Chat non vengono mai restituiti al browser. Sono cifrati AES-GCM lato Worker prima di essere scritti in D1. La chiave AES è derivata dal secret `DASHBOARD_PASSWORD`. La dashboard usa cookie di sessione HttpOnly, Secure e SameSite=Strict e un limite ai tentativi di login.

Non esporre la password amministratore e non condividere il webhook Google Chat.

## Limiti del piano gratuito e comportamento AI Horde

Il codice limita il lavoro per esecuzione (massimo 5 feed, parsing RSS limitato, massimo 20 prodotti storicizzati per passaggio, massimo 3 offerte candidate e un job AI Horde anonimo pendente per volta). I limiti Workers Free possono comunque fermare una scansione che supera i 10 ms di CPU: se accade, riduci numero/dimensione dei feed o frequenza delle operazioni.

AI Horde usa il protocollo asincrono nativo: il Worker invia un job e controlla lo stato alle esecuzioni Cron successive. L'anonimo `0000000000` ha priorità di coda inferiore e condivide i limiti di concorrenza con gli altri utenti anonimi; il fallback evita di lasciare una notifica bloccata all'infinito.

Workers AI è un provider Cloudflare opzionale, ma le chiamate modello sono soggette alle quote e alle condizioni di utilizzo del tuo account Cloudflare; non è promessa una quantità illimitata gratuita.
