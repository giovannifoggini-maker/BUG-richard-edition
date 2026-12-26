FOGLABS DEAL RADAR — ISTRUZIONI RAPIDE

1. Integra public/deal-radar/index.html nella directory pubblicata del sito Pages.
2. Integra functions/api/deal-radar/ e lib/deal-radar-core.js nella root del repository.
3. Mantieni il binding D1 chiamato DB.
4. Mantieni il secret APP_ENCRYPTION_KEY già configurato.
5. Fai commit/push sul branch collegato a Cloudflare Pages.
6. Apri /deal-radar/ e inserisci un prodotto nella sola casella di ricerca.

NUOVO FLUSSO:
- La casella accetta una richiesta in linguaggio naturale.
- L'app espande la richiesta in più ricerche web automatiche.
- Non servono API specifiche di Amazon, eBay, AliExpress, MediaWorld o Unieuro.
- AI Horde è preconfigurata e analizza i risultati trovati.
- Sono mostrati soltanto prodotti con rating verificabile >= 3,0/5.
- Prezzo, rating e fonte del rating sono visualizzati nelle schede.
- Se il rating manca o è inferiore a 3/5, il prodotto viene escluso.

ATTENZIONE:
- Searchia/Purili sono indici web pubblici, non cataloghi completi di tutti i negozi.
- Se Searchia rate-limita (HTTP 429), la app rispetta la limitazione.
- L'estrazione prezzo/rating dipende dai metadati pubblici della pagina. Nessun CAPTCHA o protezione anti-bot viene aggirato.
- Un prezzo minimo significa il più economico tra i risultati qualificati trovati, non una garanzia del minimo assoluto del mercato.
- Il rating è un requisito obbligatorio per i risultati, ma la sua presenza nei dati pubblici non è garantita.
