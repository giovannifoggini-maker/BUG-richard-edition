# FogLabs Deal Radar — Pages App (senza login interno)

Questo pacchetto aggiunge l'app Deal Radar al progetto Cloudflare Pages esistente senza sostituire il sito.

## Percorsi
- Dashboard: `/deal-radar`
- API: `/api/deal-radar/*`
- Health: `/api/deal-radar/health`

## Funzioni incluse
- Dashboard Macintosh pixel-style senza schermata/login amministratore.
- Ricerca locale tra offerte salvate per titolo e negozio, con ordinamento per recenza, sconto e prezzo.
- Raccolta da feed RSS/Atom HTTPS configurabili.
- Filtri per parole chiave e sconto minimo.
- Storico prezzi in D1 e grafico per prodotto.
- Provider AI configurabili: AI Horde pubblico (slot preinserito), Cloudflare Workers AI, API compatibili OpenAI.
- Analisi asincrona AI Horde con polling nelle scansioni successive e fallback sincrono.
- Notifiche Google Chat Cards v2 con link e grafico QuickChart.
- Scansione manuale dalla dashboard.
- Scheduler Worker opzionale per Cron ogni minuto.

## Installazione nel progetto Pages esistente
1. Aggiungi le cartelle `functions/` e `lib/` nella root del repository Pages.
2. Aggiungi `scheduler/` solo come materiale per il Worker Cron separato (non è una Pages Function).
3. Non cancellare o sostituire file esistenti del sito. Se esistono già cartelle `functions` o `lib`, unisci i contenuti evitando sovrascritture.
4. Fai commit/push sul branch di produzione collegato a Pages.
5. In Pages > Settings > Bindings, collega D1 con Variable name `DB`.
6. In Pages > Settings > Variables and Secrets, crea il Secret `APP_ENCRYPTION_KEY` con almeno 32 caratteri casuali. Questo NON è una password di accesso: serve solo a cifrare in D1 le API key dei provider e il webhook Google Chat.
7. Fai un nuovo deployment dopo aver aggiunto binding e secret.
8. Apri `/deal-radar` e prova `/api/deal-radar/health`.

## Nessun login interno
L'app non ha login, account o schermata amministratore. La dashboard e le API di configurazione sono pubblicamente raggiungibili. Chiunque abbia l'indirizzo può quindi aggiungere/modificare/eliminare provider, cambiare feed e impostazioni, configurare il webhook e avviare scansioni. Il controllo same-origin riduce richieste cross-site accidentali ma NON è autenticazione.

Se il sito è raggiungibile pubblicamente e vuoi che solo tu modifichi le impostazioni, proteggi almeno i percorsi `/deal-radar` e `/api/deal-radar/*` con Cloudflare Access a livello di Cloudflare (non viene aggiunto alcun login nell'app). Senza questa protezione, non inserire chiavi personali o webhook che non sei disposto a esporre a modifiche da parte di visitatori.

## Provider AI
- AI Horde viene inserita automaticamente come `AI Horde · API pubblica` e usa la chiave anonima `0000000000` se non viene impostata una chiave personale. È una coda comunitaria: disponibilità e tempi non sono garantiti. AI Horde valuta i prodotti letti dai feed, non esegue autonomamente ricerche nei cataloghi e-commerce.
- Workers AI richiede un binding Pages chiamato `AI` e un model ID scelto dal catalogo Cloudflare.
- API compatibili OpenAI richiedono endpoint HTTPS, modello e chiave del provider.
- Le credenziali inserite nella dashboard sono cifrate lato server con AES-GCM usando `APP_ENCRYPTION_KEY`, non vengono restituite dalle API di lettura.

## Fonti e ricerca
Il motore raccoglie RSS/Atom configurati, non esegue scraping HTML né aggira CAPTCHA o anti-bot. Non ci sono feed Amazon/eBay/MediaWorld/Unieuro garantiti preinstallati. Configura solo feed pubblici/consentiti che restituiscono XML RSS/Atom. Per ricerca strutturata eBay occorre una successiva integrazione con Browse API ufficiale.

La ricerca nella dashboard filtra le offerte già presenti nell'archivio; la scansione remota legge le fonti configurate. Lo storico è valido dal primo rilevamento in poi.

## Google Chat
Crea un incoming webhook nello spazio Chat e inseriscilo in Fonti & Chat. L'URL viene cifrato in D1. Chi possiede il webhook può pubblicare messaggi nello spazio.

## Cron automatico
Pages Functions non dispone di Cron Trigger diretto. Per scansioni automatiche usa il Worker separato in `scheduler/index.js`:
- `PAGES_CRON_URL=https://TUO-DOMINIO.pages.dev/api/deal-radar/cron/run`
- Secret `CRON_SECRET` sul Worker scheduler e anche su Pages, con lo stesso valore.
- Cron Trigger `* * * * *`.

Prima testa manualmente la scansione dalla dashboard. Lo scheduler è opzionale; la ricerca manuale funziona anche senza di esso.

## Limiti
La scansione dipende dai feed e dalle loro disponibilità. Un prezzo precedente viene considerato solo se il feed fornisce due valori leggibili; lo storico proprietario inizia dal primo rilevamento. AI Horde è asincrona e può restare in coda. Verifica quote e limiti del piano Cloudflare prima di aumentare feed e frequenza.
