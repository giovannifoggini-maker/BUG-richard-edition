SCHEDULER OPZIONALE (Worker separato)

Questo progetto contiene il solo file sorgente e wrangler.toml del servizio Cron.
Per attivarlo, creare un Worker Cloudflare separato usando scheduler/index.js, impostare
PAGES_CRON_URL con l'URL Pages effettivo e creare il Secret CRON_SECRET.
Lo stesso valore di CRON_SECRET va impostato anche nei Secrets del progetto Pages.
Aggiungere al Worker il Cron Trigger: * * * * *

Il sito Pages e le API funzionano anche senza scheduler; in tal caso la scansione è manuale.
