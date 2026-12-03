# Integrazione Telegram e bot — FogLabs PricePulse

1. Crea un bot con `@BotFather`, copia il token e avvia la chat con `/start`.
2. Recupera il Chat ID numerico della tua chat privata.
3. Su Cloudflare Pages → Settings → Variables and Secrets aggiungi `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` come Secrets.
4. Salva e redeploy. In PricePulse → Integrazioni API & Bot abilita le notifiche e prova l'invio.

Per un bot o automazione personalizzata che accetta HTTPS POST JSON, configura `BOT_WEBHOOK_URL`; `BOT_WEBHOOK_TOKEN` è un Bearer token opzionale. Aggiungi anche `PRICEPULSE_SIGNING_SECRET` per firmare le letture reali. Il payload include `source`, `event`, `timestamp`, `text`, `content` e `offers`.

Non inserire mai token o chiavi nell'HTML, nel browser o nel repository. Usa esclusivamente Secrets Cloudflare o un file `.dev.vars` locale escluso da Git.
