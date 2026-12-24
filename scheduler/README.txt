CRON WORKER (CLOUDFLARE)

Questo file è per un Worker separato, non per Pages Functions.
Creare un Worker `foglabs-deal-radar-cron`, incollare `index.js` nell'editor,
e configurare:

Variable:
PAGES_CRON_URL=https://TUO-DOMINIO.pages.dev/api/deal-radar/cron/run

Secret:
CRON_SECRET=<lo stesso valore configurato come Secret nel progetto Pages>

Cron Trigger:
* * * * *

Il Worker invia POST all'endpoint Pages protetto con Authorization: Bearer.
Prima di attivarlo, testare dashboard, login e scansione manuale.
