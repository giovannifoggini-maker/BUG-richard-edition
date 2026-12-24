const DASHBOARD_HTML = "<!doctype html>\n<html lang=\"it\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta name=\"theme-color\" content=\"#c9c9bd\"><title>FogLabs Deal Radar</title>\n<style>\n:root{--desk:#a8aaa0;--paper:#deded3;--hi:#f4f4e9;--low:#c4c5b9;--ink:#22241f;--muted:#6d7066;--line:#55584e;--orange:#d45d31;--green:#466c4e;--red:#a84b37;--shadow:3px 3px 0 #55584e55;--mono:\"Courier New\",monospace}\n*{box-sizing:border-box}body{margin:0;background-color:var(--desk);background-image:linear-gradient(45deg,#ffffff10 25%,transparent 25%,transparent 75%,#ffffff10 75%),linear-gradient(45deg,#ffffff10 25%,transparent 25%,transparent 75%,#ffffff10 75%);background-size:6px 6px;background-position:0 0,3px 3px;color:var(--ink);font:13px var(--mono);min-height:100vh}button,input,textarea,select{font:inherit;color:inherit}button{cursor:pointer}.desktop{max-width:1450px;margin:auto;padding:16px 21px 28px}.menubar{height:38px;display:flex;justify-content:space-between;align-items:center;padding:0 12px;background:var(--hi);border:1px solid var(--ink);box-shadow:inset 1px 1px white,inset -1px -1px #999a90,2px 2px var(--ink)}.menu-left,.menu-right{display:flex;align-items:center;gap:15px;white-space:nowrap}.apple{font-size:18px;font-weight:bold}.menulink{font-size:11px}.menu-right{font-size:9px;color:var(--muted)}.led{display:inline-block;width:7px;height:7px;background:#56885d;border:1px solid #2e5935;margin-right:5px}.workspace{display:grid;grid-template-columns:215px minmax(0,1fr);gap:16px;margin-top:22px;align-items:start}.sidebar,.main{min-width:0}.window{background:var(--paper);border:1px solid var(--ink);box-shadow:inset 1px 1px white,inset -1px -1px #92948a,var(--shadow);min-width:0}.titlebar{height:30px;display:flex;align-items:center;justify-content:space-between;padding:0 9px;border-bottom:1px solid var(--ink);background:repeating-linear-gradient(0deg,#e9e9df 0,#e9e9df 2px,#d1d2c7 2px,#d1d2c7 4px)}.titlebar strong{font-size:10px}.controls{display:flex;gap:4px}.sq,.close{width:10px;height:10px;border:1px solid var(--ink);background:var(--hi)}.close{background:linear-gradient(45deg,transparent 44%,var(--ink) 45%,var(--ink) 55%,transparent 56%),linear-gradient(135deg,transparent 44%,var(--ink) 45%,var(--ink) 55%,transparent 56%),var(--hi)}.sidebox{margin-bottom:13px}.sidebody{padding:13px}.mark{width:43px;height:43px;background:var(--ink);color:var(--hi);display:grid;place-items:center;font-weight:bold;font-size:21px;outline:1px solid var(--hi);outline-offset:-5px;box-shadow:3px 3px var(--orange);margin-bottom:12px}.brand{font-weight:bold;letter-spacing:1.7px;font-size:12px}.subbrand{font-size:8px;color:var(--muted);letter-spacing:1px;margin-top:5px}.navlabel{font-size:8px;color:var(--muted);letter-spacing:1.3px;font-weight:bold;margin:15px 0 7px}.nav{display:grid;gap:4px}.nav button{background:transparent;border:1px solid transparent;text-align:left;padding:8px;font-size:10px}.nav button:hover{background:#eeeede;border-color:#aaa}.nav button.active{background:var(--ink);color:var(--hi);border-color:var(--ink);box-shadow:2px 2px var(--orange)}.sidehint{border-top:1px solid #aeb0a4;padding-top:11px;margin-top:13px;font-size:9px;line-height:1.7;color:var(--muted)}.hero{display:flex;justify-content:space-between;align-items:flex-end;gap:15px;margin:2px 0 17px}.eyebrow{font-size:9px;letter-spacing:2px;color:var(--green);font-weight:bold;margin-bottom:10px}h1{font-size:clamp(23px,3vw,34px);line-height:1.1;letter-spacing:-1.5px;margin:0}h1 i{color:var(--orange);font-style:normal}.intro{font-size:10px;line-height:1.7;color:var(--muted);margin:9px 0 0}.clock{padding:10px 12px;background:var(--hi);border:1px solid var(--ink);box-shadow:inset 1px 1px white,inset -1px -1px #999,2px 2px var(--ink);min-width:145px}.clock span{display:block;color:var(--muted);font-size:8px;letter-spacing:1px;margin-bottom:7px}.clock b{font-size:14px}.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;margin-bottom:13px}.stat{padding:11px;background:var(--hi);border:1px solid var(--ink);box-shadow:inset 1px 1px white,inset -1px -1px #999,2px 2px #55584e55;min-height:74px}.stat small{display:block;color:var(--muted);font-size:8px;letter-spacing:.8px;margin-bottom:12px}.stat b{font-size:17px}.green{color:var(--green)}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:9px;flex-wrap:wrap;margin:15px 0 11px}.tabs{display:flex;gap:5px;flex-wrap:wrap}.btn{border:1px solid var(--ink);background:var(--paper);padding:8px 11px;font-size:9px;box-shadow:inset 1px 1px white,inset -1px -1px #999,2px 2px #55584e55}.btn:hover{box-shadow:inset 1px 1px white,inset -1px -1px #999,3px 3px var(--orange);transform:translate(-1px,-1px)}.btn.active{background:var(--ink);color:var(--hi);box-shadow:2px 2px var(--orange)}.btn.primary{background:var(--orange);color:white;font-weight:bold}.btn.danger{color:var(--red)}.panel{display:none}.panel.active{display:block}.grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(250px,.65fr);gap:12px}.body{padding:13px}.panelhead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:11px}.panelhead b{font-size:10px}.muted{color:var(--muted);font-size:9px}.cards{display:grid;gap:9px}.provider{padding:11px;background:#e9e9df;border:1px solid #92948a;box-shadow:inset 1px 1px white}.prow{display:flex;justify-content:space-between;gap:10px;align-items:center}.pname{font-weight:bold;font-size:11px}.ptype{font-size:8px;color:var(--muted);margin-top:5px}.badge{display:inline-block;padding:4px 6px;background:#d7e5d4;color:#315d3b;border:1px solid #809680;font-size:8px}.badge.off{background:#e2dfd5;color:#777}.provider-actions{display:flex;gap:6px;margin-top:9px}.formgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.field{display:grid;gap:5px}.field.full{grid-column:1/-1}.field label{font-size:9px;color:#55584f;font-weight:bold}.field input,.field textarea,.field select{width:100%;padding:9px;background:#f0f0e5;border:1px solid var(--ink);box-shadow:inset 1px 1px #a5a69c;outline:none;font-size:10px}.field input:focus,.field textarea:focus,.field select:focus{outline:2px solid var(--orange);outline-offset:1px}.field textarea{min-height:88px;resize:vertical;line-height:1.5}.help{font-size:8px;color:var(--muted);line-height:1.5}.formactions{display:flex;gap:7px;flex-wrap:wrap;margin-top:12px}.divider{border:0;border-top:1px solid #aaa;margin:13px 0}.note{font-size:9px;line-height:1.7;color:#686a61;background:#e8e8dd;border-left:3px solid var(--green);padding:9px;margin:10px 0}.notice{padding:10px;border:1px solid #aaa;background:#e8e8dd;font-size:9px;line-height:1.7;margin-bottom:12px}.deals{display:grid;gap:8px}.deal{padding:10px;background:#e9e9df;border:1px solid #96988d}.dealhead,.dealfoot{display:flex;justify-content:space-between;gap:9px;align-items:center}.store{font-size:8px;color:var(--green);font-weight:bold;letter-spacing:1px}.discount{background:var(--orange);color:white;padding:4px 6px;font-size:9px}.deal h3{font-size:10px;line-height:1.5;margin:8px 0}.price{color:var(--green);font-size:14px;font-weight:bold}.old{text-decoration:line-through;color:var(--muted);font-size:9px;margin-left:9px}.dealfoot{border-top:1px dotted #aaa;margin-top:8px;padding-top:7px}.deal a{font-size:9px;color:var(--ink);text-decoration:none;border-bottom:2px solid var(--orange)}.deal p{font-size:9px;line-height:1.6;color:#5d5f56;margin:8px 0}.empty{padding:25px 10px;text-align:center;color:var(--muted);font-size:10px;line-height:1.7}.status{font-size:8px;color:var(--muted)}.statusbar{display:flex;justify-content:space-between;gap:9px;padding:5px 9px;background:#c9cabf;border-top:1px solid #85877d;font-size:8px;color:#5b5e55}.hidden{display:none!important}.loginwrap{max-width:440px;margin:9vh auto 0}.loginbody{padding:22px}.loginbody h2{font-size:15px;margin:0 0 8px}.loginbody p{font-size:10px;line-height:1.6;color:var(--muted)}.loginrow{display:flex;gap:7px}.loginrow input{flex:1;min-width:0;padding:10px;background:#f0f0e5;border:1px solid var(--ink)}.toast{position:fixed;right:20px;bottom:20px;max-width:360px;background:var(--ink);color:white;padding:12px 15px;box-shadow:4px 4px var(--orange);font-size:10px;z-index:10}.footer{display:flex;justify-content:space-between;gap:9px;flex-wrap:wrap;color:#575a51;font-size:8px;padding:12px 2px}.chart{width:100%;height:auto;background:#e9e9df;border:1px solid #a9aa9f}.chart svg{display:block;width:100%;height:auto}.smalltable{font-size:9px;line-height:1.7;color:var(--muted)}\n@media(max-width:980px){.grid2{grid-template-columns:1fr}.workspace{grid-template-columns:185px minmax(0,1fr)}}@media(max-width:760px){.desktop{padding:9px}.workspace{grid-template-columns:1fr}.sidebar{display:grid;grid-template-columns:1fr}.sidebox:first-child{display:none}.nav{grid-template-columns:repeat(3,1fr)}.nav button{text-align:center}.stats{grid-template-columns:repeat(2,1fr)}.hero{align-items:flex-start;flex-direction:column}.clock{width:100%}.menu-left{gap:9px}.menu-left .menulink:nth-last-child(-n+2){display:none}.menu-right{font-size:8px}.formgrid{grid-template-columns:1fr}.field.full{grid-column:auto}}@media(max-width:480px){.tabs{width:100%}.tabs .btn{flex:1}.toolbar>.btn{width:100%}}\n</style>\n</head>\n<body>\n<div class=\"desktop\">\n  <nav class=\"menubar\"><div class=\"menu-left\"><span class=\"apple\">◈</span><b class=\"menulink\">FogLabs</b><span class=\"menulink\">File</span><span class=\"menulink\">Modifica</span><span class=\"menulink\">Vista</span></div><div class=\"menu-right\"><span><i class=\"led\"></i> RADAR ONLINE</span><span id=\"topDate\">--/--/----</span><b id=\"topTime\">--:--</b></div></nav>\n  <section id=\"loginView\" class=\"loginwrap window\"><div class=\"titlebar\"><strong>ACCESSO_AMMINISTRATORE</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"loginbody\"><div class=\"mark\">F_</div><h2>FOGLABS DEAL RADAR</h2><p>Accedi al pannello di controllo. La password viene verificata dal Worker e non viene salvata nel browser.</p><div class=\"loginrow\"><input id=\"loginPassword\" type=\"password\" placeholder=\"Password amministratore\" autocomplete=\"current-password\"><button id=\"loginBtn\" class=\"btn primary\">ENTRA →</button></div><p id=\"loginHint\" class=\"help\">Configura prima il secret DASHBOARD_PASSWORD nelle impostazioni del Worker Cloudflare.</p></div></section>\n  <div id=\"appView\" class=\"workspace hidden\">\n    <aside class=\"sidebar\">\n      <section class=\"window sidebox\"><div class=\"titlebar\"><strong>ABOUT_THIS_MAC</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"sidebody\"><div class=\"mark\">F_</div><div class=\"brand\">FOGLABS</div><div class=\"subbrand\">PRICE INTELLIGENCE LAB</div><div class=\"sidehint\"><b>DEAL RADAR / CF EDITION</b><br>Un osservatorio automatico per offerte, prezzi e storico verificabile.</div></div></section>\n      <section class=\"window sidebox\"><div class=\"titlebar\"><strong>NAVIGATORE</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"sq\"></i></div></div><div class=\"sidebody\"><div class=\"nav\"><button class=\"active\" data-tab=\"overview\">▦ PANORAMICA</button><button data-tab=\"providers\">◈ PROVIDER IA</button><button data-tab=\"settings\">⚙ FONTI & CHAT</button></div><div class=\"sidehint\"><i class=\"led\"></i> WORKER OPERATIVO<br>Cron programmato ogni minuto.</div><button id=\"logoutBtn\" class=\"btn\" style=\"width:100%;margin-top:9px\">ESCI DAL PANNELLO</button></div></section>\n    </aside>\n    <main class=\"main\">\n      <header class=\"hero\"><div><div class=\"eyebrow\">◼ FOGLABS / MARKET OBSERVATORY / CLOUDFLARE</div><h1>DEAL RADAR<i>_</i></h1><p class=\"intro\">Controllo offerte, valutazione IA e monitoraggio storico.<br>Tutto configurabile da questo pannello.</p></div><div class=\"clock\"><span>LOCAL SYSTEM TIME</span><b id=\"clock\">--:--:--</b></div></header>\n      <div class=\"stats\"><div class=\"stat\"><small>OFFERTE IN ARCHIVIO</small><b id=\"statProducts\">—</b></div><div class=\"stat\"><small>ULTIMO CONTROLLO</small><b id=\"statScan\">—</b></div><div class=\"stat\"><small>NOTIFICHE INVIATE</small><b id=\"statSent\">—</b></div><div class=\"stat\"><small>PROVIDER ATTIVI</small><b id=\"statProviders\" class=\"green\">—</b></div></div>\n      <div class=\"toolbar\"><div class=\"tabs\"><button class=\"btn active\" data-tab=\"overview\">PANORAMICA</button><button class=\"btn\" data-tab=\"providers\">PROVIDER IA</button><button class=\"btn\" data-tab=\"settings\">FONTI & CHAT</button></div><button class=\"btn primary\" id=\"runBtn\">⟳ AVVIA CONTROLLO</button></div>\n\n      <section id=\"tab-overview\" class=\"panel active\">\n        <div class=\"grid2\">\n          <section class=\"window\"><div class=\"titlebar\"><strong>OFFERS_DATABASE — RISULTATI RECENTI</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><div class=\"panelhead\"><b>OFFERTE MONITORATE</b><span class=\"muted\" id=\"dealCount\">0 RISULTATI</span></div><div id=\"deals\" class=\"deals\"><div class=\"empty\">Nessuna offerta ancora. Configura almeno un feed RSS e avvia il controllo.</div></div></div><div class=\"statusbar\"><span id=\"dbStatus\">DATABASE: CONNESSIONE</span><span>READ ONLY</span></div></section>\n          <div>\n            <section class=\"window\" style=\"margin-bottom:12px\"><div class=\"titlebar\"><strong>PRICE_HISTORY — SELEZIONE</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><div id=\"historyChart\" class=\"chart\"><div class=\"empty\">Seleziona un prodotto per visualizzare lo storico prezzi.</div></div><p class=\"help\">Il grafico mostra solo rilevamenti reali salvati da D1.</p></div></section>\n            <section class=\"window\"><div class=\"titlebar\"><strong>ENGINE_STATUS</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><div class=\"smalltable\" id=\"engineInfo\">D1 DATABASE · IN ATTESA<br>AI ENGINE · IN ATTESA<br>GOOGLE CHAT · NON CONFIGURATO<br>CRON · OGNI MINUTO</div></div></section>\n          </div>\n        </div>\n      </section>\n\n      <section id=\"tab-providers\" class=\"panel\">\n        <div class=\"notice\"><b>AI HORDE È GIÀ PRECONFIGURATA.</b> Usa l'API pubblica anonima senza chiederti una chiave. La priorità anonima è bassa e i risultati possono restare in coda. I provider sono ordinati per priorità: numero più basso = provato prima.</div>\n        <div class=\"grid2\">\n          <section class=\"window\"><div class=\"titlebar\"><strong>AI_PROVIDER_SLOTS</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><div class=\"panelhead\"><b>PROVIDER CONFIGURATI</b><button class=\"btn primary\" id=\"newProviderBtn\">+ AGGIUNGI SLOT</button></div><div id=\"providerList\" class=\"cards\"><div class=\"empty\">Caricamento provider...</div></div></div></section>\n          <section class=\"window\"><div class=\"titlebar\"><strong>PROVIDER_EDITOR</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\">\n            <form id=\"providerForm\"><input type=\"hidden\" id=\"providerId\"><div class=\"formgrid\">\n              <div class=\"field full\"><label for=\"providerName\">NOME SLOT</label><input id=\"providerName\" maxlength=\"60\" required placeholder=\"Es. AI secondaria\"></div>\n              <div class=\"field\"><label for=\"providerKind\">TIPO PROVIDER</label><select id=\"providerKind\"><option value=\"aihorde\">AI Horde (API pubblica)</option><option value=\"cloudflare_ai\">Cloudflare Workers AI</option><option value=\"openai_compatible\">API compatibile OpenAI</option></select></div>\n              <div class=\"field\"><label for=\"providerPriority\">PRIORITÀ</label><input id=\"providerPriority\" type=\"number\" min=\"1\" max=\"99\" value=\"2\"></div>\n              <div class=\"field full\" id=\"providerUrlWrap\"><label for=\"providerUrl\">URL BASE API HTTPS</label><input id=\"providerUrl\" type=\"url\" placeholder=\"https://api.example.com/v1\"><span class=\"help\">Solo per API compatibili con /chat/completions. L'URL viene contattato dal Worker.</span></div>\n              <div class=\"field full\"><label for=\"providerModel\">MODELLO</label><input id=\"providerModel\" maxlength=\"180\" placeholder=\"Es. nome-modello (facoltativo per AI Horde)\"></div>\n              <div class=\"field full\" id=\"providerKeyWrap\"><label for=\"providerKey\">CHIAVE API (OPZIONALE PER AI HORDE)</label><input id=\"providerKey\" type=\"password\" autocomplete=\"new-password\" placeholder=\"Lascia vuoto per mantenere la chiave già salvata\"><span class=\"help\">La chiave viene cifrata prima di essere salvata in D1. Non viene mai restituita al browser.</span></div>\n              <div class=\"field full\"><label><input id=\"providerEnabled\" type=\"checkbox\" checked style=\"width:auto;box-shadow:none\"> SLOT ATTIVO</label><span class=\"help\" id=\"providerTypeHelp\">AI Horde usa la chiave anonima pubblica se non inserisci una chiave personale.</span></div>\n            </div><div class=\"formactions\"><button class=\"btn primary\" type=\"submit\">SALVA PROVIDER</button><button class=\"btn\" type=\"button\" id=\"providerClearBtn\">NUOVO SLOT</button><button class=\"btn danger\" type=\"button\" id=\"providerDeleteBtn\" disabled>ELIMINA</button></div></form>\n          </div></section>\n        </div>\n        <div class=\"note\">Fallback automatico: il Worker prova i provider attivi in ordine di priorità. AI Horde usa una coda asincrona; se non completa entro il tempo previsto, il sistema prova il successivo provider sincrono disponibile. Cloudflare Workers AI richiede il binding AI sul Worker.</div>\n      </section>\n\n      <section id=\"tab-settings\" class=\"panel\">\n        <div class=\"grid2\">\n          <section class=\"window\"><div class=\"titlebar\"><strong>MARKET_SOURCES_CONFIG</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><form id=\"settingsForm\"><div class=\"formgrid\">\n            <div class=\"field full\"><label for=\"feeds\">FEED RSS / ATOM (UNO PER RIGA)</label><textarea id=\"feeds\" placeholder=\"https://example.com/offerte.rss\"></textarea><span class=\"help\">Inserisci solo feed pubblici e consentiti. Il progetto non effettua scraping HTML né aggira CAPTCHA.</span></div>\n            <div class=\"field full\"><label for=\"keywords\">PAROLE CHIAVE (SEPARATE DA VIRGOLA)</label><input id=\"keywords\" placeholder=\"ssd, monitor, notebook, cuffie\"></div>\n            <div class=\"field\"><label for=\"minDiscount\">SCONTO MINIMO %</label><input id=\"minDiscount\" type=\"number\" min=\"0\" max=\"99\" value=\"15\"></div>\n            <div class=\"field\"><label for=\"maxDeals\">MASSIMO OFFERTE PER SCANSIONE</label><input id=\"maxDeals\" type=\"number\" min=\"1\" max=\"8\" value=\"3\"></div>\n            <div class=\"field full\"><label for=\"chatWebhook\">GOOGLE CHAT INCOMING WEBHOOK</label><input id=\"chatWebhook\" type=\"password\" placeholder=\"Lascia vuoto per mantenere quello salvato\" autocomplete=\"new-password\"><span id=\"chatWebhookState\" class=\"help\">Webhook non configurato.</span></div>\n            <div class=\"field full\"><label><input type=\"checkbox\" id=\"clearWebhook\" style=\"width:auto;box-shadow:none\"> RIMUOVI WEBHOOK SALVATO</label></div>\n          </div><div class=\"formactions\"><button class=\"btn primary\" type=\"submit\">SALVA IMPOSTAZIONI</button><button class=\"btn\" type=\"button\" id=\"testChatBtn\">TESTA GOOGLE CHAT</button></div></form></div></section>\n          <section class=\"window\"><div class=\"titlebar\"><strong>CLOUDFLARE_RUNTIME</strong><div class=\"controls\"><i class=\"sq\"></i><i class=\"close\"></i></div></div><div class=\"body\"><div class=\"notice\"><b>REQUISITI DEL WORKER</b><br>• Binding D1 con nome <code>DB</code><br>• Secret <code>DASHBOARD_PASSWORD</code><br>• Cron Trigger <code>* * * * *</code><br>• Binding AI opzionale per Workers AI</div><div class=\"note\">Il progetto usa D1 per dati e storico. Le chiavi API e il webhook sono cifrati con AES-GCM usando una chiave derivata dal secret DASHBOARD_PASSWORD.</div><p class=\"help\">Non cambiare la password amministratore dopo aver salvato chiavi e webhook senza prima esportare o reinserire le credenziali: la password deriva la chiave di cifratura.</p><div class=\"formactions\"><button class=\"btn\" id=\"reloadBtn\" type=\"button\">RICARICA DATI</button></div></div></section>\n        </div>\n      </section>\n      <footer class=\"footer\"><span>FOGLABS / DEAL RADAR · CLOUDFLARE EDITION</span><span id=\"lastRun\">ULTIMO SCAN: IN ATTESA</span><span class=\"green\">■ SYSTEM NOMINAL</span></footer>\n    </main>\n  </div>\n</div>\n<div id=\"toast\" class=\"toast hidden\"></div>\n<script>\nconst $=id=>document.getElementById(id);let providers=[],deals=[];let activeTab='overview';\nconst api=async(path,options={})=>{const r=await fetch(path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...(options.headers||{})}});const data=await r.json().catch(()=>({error:'Risposta non valida'}));if(!r.ok)throw new Error(data.error||`HTTP ${r.status}`);return data};\nfunction toast(msg){const t=$('toast');t.textContent=msg;t.classList.remove('hidden');setTimeout(()=>t.classList.add('hidden'),4200)}\nfunction esc(s){return String(s??'').replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]))}\nfunction money(n){return n==null?'—':new Intl.NumberFormat('it-IT',{style:'currency',currency:'EUR'}).format(n)}\nfunction setTab(tab){activeTab=tab;document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x.dataset.tab===tab));document.querySelectorAll('.panel').forEach(x=>x.classList.toggle('active',x.id===`tab-${tab}`))}\nfunction tick(){const d=new Date();$('clock').textContent=d.toLocaleTimeString('it-IT');$('topTime').textContent=d.toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'});$('topDate').textContent=d.toLocaleDateString('it-IT')};setInterval(tick,1000);tick();\nfunction showLogin(){ $('loginView').classList.remove('hidden');$('appView').classList.add('hidden') }\nfunction showApp(){ $('loginView').classList.add('hidden');$('appView').classList.remove('hidden') }\nasync function boot(){try{const s=await api('/api/session');if(s.authenticated){showApp();await loadAll()}else showLogin()}catch(e){showLogin();$('loginHint').textContent='Il Worker non riesce a raggiungere D1 o DASHBOARD_PASSWORD non è configurato: '+e.message}}\n$('loginBtn').onclick=async()=>{try{await api('/api/login',{method:'POST',body:JSON.stringify({password:$('loginPassword').value})});$('loginPassword').value='';showApp();await loadAll();toast('Accesso autorizzato.')}catch(e){toast(e.message)}};\n$('loginPassword').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click()});\n$('logoutBtn').onclick=async()=>{await api('/api/logout',{method:'POST',body:'{}'});showLogin()};\ndocument.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>setTab(b.dataset.tab)));\nasync function loadAll(){await loadProviders();await loadSettings();await loadDeals();await loadStatus()}\nasync function loadProviders(){const d=await api('/api/providers');providers=d.providers||[];$('statProviders').textContent=providers.filter(p=>p.enabled).length;renderProviders()}\nfunction renderProviders(){if(!providers.length){$('providerList').innerHTML='<div class=\"empty\">Nessun provider configurato.</div>';return}$('providerList').innerHTML=providers.map(p=>`<div class=\"provider\"><div class=\"prow\"><div><div class=\"pname\">${esc(p.name)}</div><div class=\"ptype\">${esc(p.kindLabel)} · PRIORITÀ ${p.priority} · ${esc(p.model||'MODELLO AUTOMATICO')}</div></div><span class=\"badge ${p.enabled?'':'off'}\">${p.enabled?'ATTIVO':'DISATTIVO'}</span></div><div class=\"help\">${p.hasApiKey?'CHIAVE CIFRATA SALVATA':p.kind==='aihorde'?'API PUBBLICA ANONIMA':p.kind==='cloudflare_ai'?'USA IL BINDING CLOUDFLARE AI':'CHIAVE NON CONFIGURATA'}</div><div class=\"provider-actions\"><button class=\"btn\" data-edit=\"${esc(p.id)}\">MODIFICA</button><button class=\"btn\" data-test=\"${esc(p.id)}\">TEST</button>${p.id!=='aihorde-public'?`<button class=\"btn danger\" data-delete=\"${esc(p.id)}\">ELIMINA</button>`:''}</div></div>`).join('');document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editProvider(b.dataset.edit));document.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteProvider(b.dataset.delete));document.querySelectorAll('[data-test]').forEach(b=>b.onclick=()=>testProvider(b.dataset.test))}\nfunction clearProviderForm(){ $('providerForm').reset();$('providerId').value='';$('providerName').value='';$('providerKind').value='openai_compatible';$('providerPriority').value='2';$('providerEnabled').checked=true;$('providerKey').value='';$('providerKey').placeholder='Inserisci la chiave API';$('providerDeleteBtn').disabled=true;updateProviderFields() }\nfunction editProvider(id){const p=providers.find(x=>x.id===id);if(!p)return;$('providerId').value=p.id;$('providerName').value=p.name;$('providerKind').value=p.kind;$('providerPriority').value=p.priority;$('providerUrl').value=p.baseUrl||'';$('providerModel').value=p.model||'';$('providerKey').value='';$('providerKey').placeholder=p.hasApiKey?'Chiave salvata: lascia vuoto per mantenerla':'Inserisci la chiave API';$('providerEnabled').checked=!!p.enabled;$('providerDeleteBtn').disabled=p.id==='aihorde-public';updateProviderFields();setTab('providers')}\nfunction updateProviderFields(){const k=$('providerKind').value;$('providerUrlWrap').classList.toggle('hidden',k!=='openai_compatible');$('providerKeyWrap').classList.toggle('hidden',k==='cloudflare_ai');$('providerTypeHelp').textContent=k==='aihorde'?'API Horde pubblica: usa 0000000000 se non inserisci una chiave. La coda anonima può essere lenta.':k==='cloudflare_ai'?'Richiede il binding Workers AI chiamato AI. Nessuna chiave API personale.':'Inserisci URL base HTTPS, modello e la chiave prevista dal provider.'}\n$('providerKind').onchange=updateProviderFields;$('newProviderBtn').onclick=clearProviderForm;$('providerClearBtn').onclick=clearProviderForm;\n$('providerForm').onsubmit=async e=>{e.preventDefault();try{const body={id:$('providerId').value||undefined,name:$('providerName').value,kind:$('providerKind').value,priority:Number($('providerPriority').value),baseUrl:$('providerUrl').value,model:$('providerModel').value,apiKey:$('providerKey').value,enabled:$('providerEnabled').checked};await api('/api/providers',{method:'POST',body:JSON.stringify(body)});await loadProviders();clearProviderForm();toast('Provider salvato e cifrato in D1.')}catch(e){toast(e.message)}};\nasync function deleteProvider(id){if(!confirm('Eliminare questo provider?'))return;try{await api('/api/providers/'+encodeURIComponent(id),{method:'DELETE'});await loadProviders();clearProviderForm();toast('Provider eliminato.')}catch(e){toast(e.message)}};\nasync function testProvider(id){try{const r=await api('/api/providers/test',{method:'POST',body:JSON.stringify({id})});toast(r.message)}catch(e){toast(e.message)}}\n$('providerDeleteBtn').onclick=()=>deleteProvider($('providerId').value);\nasync function loadSettings(){const s=await api('/api/settings');$('feeds').value=(s.feeds||[]).join('\\n');$('keywords').value=s.keywords||'';$('minDiscount').value=s.minDiscount??15;$('maxDeals').value=s.maxDeals??3;$('chatWebhook').value='';$('chatWebhook').placeholder=s.chatWebhookConfigured?'Webhook salvato: lascia vuoto per mantenerlo':'https://chat.googleapis.com/...';$('chatWebhookState').textContent=s.chatWebhookConfigured?'Webhook Google Chat salvato e cifrato.':'Webhook non configurato.';$('clearWebhook').checked=false}\n$('settingsForm').onsubmit=async e=>{e.preventDefault();try{const body={feeds:$('feeds').value,keywords:$('keywords').value,minDiscount:Number($('minDiscount').value),maxDeals:Number($('maxDeals').value),chatWebhook:$('chatWebhook').value,clearWebhook:$('clearWebhook').checked};await api('/api/settings',{method:'POST',body:JSON.stringify(body)});await loadSettings();toast('Impostazioni salvate in D1.')}catch(e){toast(e.message)}};\nfunction chartSvg(history){const a=(history||[]).slice(-30);if(a.length<2)return '<div class=\"empty\">Servono almeno due rilevamenti di prezzo distinti.</div>';const v=a.map(x=>Number(x.price)),min=Math.min(...v),max=Math.max(...v),span=max-min||1;const pts=v.map((n,i)=>`${12+i*276/(v.length-1)},${103-(n-(min-span*.1))/(span*1.2)*88}`).join(' ');return `<svg viewBox=\"0 0 300 122\" role=\"img\" aria-label=\"Grafico storico prezzi\"><path d=\"M8 25H292M8 62H292M8 103H292\" stroke=\"#bfc0b5\" stroke-dasharray=\"3 3\"/><polyline points=\"${pts}\" fill=\"none\" stroke=\"#466c4e\" stroke-width=\"2.5\"/><text x=\"10\" y=\"14\" font-size=\"8\" fill=\"#65675f\">${money(max)}</text><text x=\"10\" y=\"118\" font-size=\"8\" fill=\"#65675f\">${money(min)}</text></svg>`}\nfunction renderDeals(){ $('dealCount').textContent=deals.length+' RISULTATI';if(!deals.length){$('deals').innerHTML='<div class=\"empty\">Nessuna offerta nell’archivio. Aggiungi feed RSS autorizzati nella sezione Fonti & Chat.</div>';return}$('deals').innerHTML=deals.map((d,i)=>`<article class=\"deal\" data-deal=\"${i}\"><div class=\"dealhead\"><span class=\"store\">▸ ${esc(d.store)}</span><span class=\"discount\">${d.discountPercentage==null?'PREZZO RILEVATO':'-'+d.discountPercentage+'%'}</span></div><h3>${esc(d.title)}</h3><div><span class=\"price\">${money(d.currentPrice)}</span><span class=\"old\">${money(d.oldPrice)}</span></div><p>${esc(d.verdict||'Analisi non ancora disponibile.')}</p><div class=\"dealfoot\"><a href=\"${esc(d.url)}\" rel=\"noopener noreferrer\" target=\"_blank\">APRI OFFERTA ↗</a><span class=\"muted\">${d.lastSeenAt?new Date(d.lastSeenAt).toLocaleString('it-IT'):''}</span></div></article>`).join('');document.querySelectorAll('[data-deal]').forEach(el=>el.onclick=e=>{if(e.target.closest('a'))return;const d=deals[Number(el.dataset.deal)];$('historyChart').innerHTML=chartSvg(d.history)})}\nasync function loadDeals(){const d=await api('/api/deals');deals=d.deals||[];renderDeals();$('statProducts').textContent=d.stats?.products??deals.length;$('dbStatus').textContent='DATABASE: ONLINE · '+deals.length+' OFFERTE'}\nasync function loadStatus(){const d=await api('/api/status');const r=d.lastRun;$('statScan').textContent=r?.timestamp?new Date(r.timestamp).toLocaleTimeString('it-IT',{hour:'2-digit',minute:'2-digit'}):'—';$('statSent').textContent=r?.sent??'—';$('lastRun').textContent=r?.timestamp?'ULTIMO SCAN: '+new Date(r.timestamp).toLocaleString('it-IT'):'ULTIMO SCAN: IN ATTESA';$('engineInfo').innerHTML=`D1 DATABASE · ONLINE<br>AI PROVIDER · ${providers.filter(p=>p.enabled).length} ATTIVI<br>GOOGLE CHAT · ${$('chatWebhookState').textContent.includes('salvato')?'CONFIGURATO':'DA CONFIGURARE'}<br>CRON · OGNI MINUTO<br>ULTIMO REPORT · ${r?esc(`${r.scanned} letti / ${r.queued} in coda`):'IN ATTESA'}`}\n$('runBtn').onclick=async()=>{const b=$('runBtn');b.disabled=true;b.textContent='⟳ CONTROLLO IN CORSO';try{const r=await api('/api/run-now',{method:'POST',body:'{}'});toast(`Controllo completato: ${r.scanned} elementi, ${r.sent} notifiche, ${r.queued} analisi in coda.`);await loadAll()}catch(e){toast(e.message)}finally{b.disabled=false;b.textContent='⟳ AVVIA CONTROLLO'}};\n$('reloadBtn').onclick=loadAll;\n$('testChatBtn').onclick=async()=>{try{const r=await api('/api/chat/test',{method:'POST',body:'{}'});toast(r.message)}catch(e){toast(e.message)}};\nboot();\n</script>\n</body></html>\n";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const APP_LABEL = "FogLabsDealRadar:v2";
const HORDE_URL = "https://aihorde.net/api";
const DEFAULT_ANON_KEY = "0000000000";
const MAX_FEEDS = 5;
const MAX_ITEMS_PER_FEED = 25;
const MAX_TRACKED_PER_RUN = 20;
const MAX_QUEUE_PER_RUN = 1;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS app_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_providers (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL,
    base_url TEXT NOT NULL DEFAULT '', model TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1, priority INTEGER NOT NULL DEFAULT 10,
    encrypted_api_key TEXT, updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY, title TEXT NOT NULL, store TEXT NOT NULL,
    url TEXT NOT NULL UNIQUE, source TEXT NOT NULL DEFAULT '',
    current_price REAL NOT NULL, old_price REAL, discount_pct REAL,
    last_seen_at TEXT NOT NULL, last_analyzed_price REAL,
    last_notified_price REAL, last_notified_at TEXT, verdict TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS price_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT, product_id TEXT NOT NULL,
    price REAL NOT NULL, recorded_at TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
  )`,
  `CREATE INDEX IF NOT EXISTS idx_price_history_product_time ON price_history(product_id, recorded_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_products_seen ON products(last_seen_at DESC)`,
  `CREATE TABLE IF NOT EXISTS ai_jobs (
    id TEXT PRIMARY KEY, product_id TEXT NOT NULL, provider_id TEXT NOT NULL,
    provider_priority INTEGER NOT NULL, job_id TEXT NOT NULL,
    status TEXT NOT NULL, payload_json TEXT NOT NULL,
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
    FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_jobs_open_product ON ai_jobs(product_id) WHERE status IN ('waiting','queued')`,
  `CREATE TABLE IF NOT EXISTS login_throttle (
    ip_hash TEXT PRIMARY KEY, failures INTEGER NOT NULL,
    window_start INTEGER NOT NULL, blocked_until INTEGER NOT NULL DEFAULT 0
  )`
];

const json = (data, status = 200, headers = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers }
});
const textResponse = (body, status = 200, headers = {}) => new Response(body, {
  status, headers: { "content-type": "text/plain; charset=utf-8", ...headers }
});
const isoNow = () => new Date().toISOString();
const clamp = (n, min, max) => Math.max(min, Math.min(max, Number(n) || min));

function b64url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}
async function sha256(value) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(String(value)));
  return [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function constantTimeStringEqual(a, b) {
  const [x, y] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
function parseCookies(request) {
  return Object.fromEntries((request.headers.get("Cookie") || "").split(";").map(part => {
    const i = part.indexOf("=");
    return i < 0 ? ["", ""] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }).filter(([k]) => k));
}
async function hmacKey(env) {
  if (!env.DASHBOARD_PASSWORD) throw new Error("Secret DASHBOARD_PASSWORD non configurato.");
  return crypto.subtle.importKey("raw", encoder.encode(env.DASHBOARD_PASSWORD), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
async function createSession(env) {
  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(env), encoder.encode(expires));
  return `${expires}.${b64url(new Uint8Array(signature))}`;
}
async function verifySession(request, env) {
  try {
    const token = parseCookies(request).fl_session || "";
    const [expires, signature] = token.split(".");
    if (!expires || !signature || Number(expires) < Date.now()) return false;
    return await crypto.subtle.verify("HMAC", await hmacKey(env), fromB64url(signature), encoder.encode(expires));
  } catch { return false; }
}
function sessionCookie(value, maxAge = 28800) {
  return `fl_session=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}
function requireSameOrigin(request) {
  const origin = request.headers.get("Origin");
  return origin === new URL(request.url).origin;
}
async function encryptionKey(env) {
  if (!env.DASHBOARD_PASSWORD) throw new Error("Secret DASHBOARD_PASSWORD non configurato.");
  const raw = await crypto.subtle.digest("SHA-256", encoder.encode(`${APP_LABEL}|${env.DASHBOARD_PASSWORD}`));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}
async function encryptSecret(env, value) {
  if (!value) return null;
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await encryptionKey(env), encoder.encode(value));
  const combined = new Uint8Array(iv.length + cipher.byteLength);
  combined.set(iv, 0); combined.set(new Uint8Array(cipher), iv.length);
  return b64url(combined);
}
async function decryptSecret(env, value) {
  if (!value) return "";
  const packed = fromB64url(value);
  const iv = packed.slice(0, 12), cipher = packed.slice(12);
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await encryptionKey(env), cipher);
  return decoder.decode(clear);
}

async function ensureSchema(db) {
  if (!db) throw new Error("Binding D1 DB non configurato sul Worker.");
  await db.prepare("CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)").run();
  const version = await db.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").first();
  if (version?.value !== "2") {
    for (const statement of SCHEMA) await db.prepare(statement).run();
    await db.prepare("INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', '2')").run();
  }
  await db.prepare(`INSERT OR IGNORE INTO ai_providers
    (id,name,kind,base_url,model,enabled,priority,encrypted_api_key,updated_at)
    VALUES ('aihorde-public','AI Horde · API pubblica','aihorde',?, '',1,1,NULL,?)`)
    .bind(HORDE_URL, isoNow()).run();
}
async function setting(db, key, fallback = "") {
  const row = await db.prepare("SELECT value FROM app_settings WHERE key = ?").bind(key).first();
  return row ? row.value : fallback;
}
async function saveSetting(db, key, value) {
  await db.prepare(`INSERT INTO app_settings(key,value,updated_at) VALUES(?,?,?)
    ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at`)
    .bind(key, String(value), isoNow()).run();
}
async function getConfig(db, env) {
  const [feeds, keywords, minDiscount, maxDeals, encryptedWebhook] = await Promise.all([
    setting(db, "rss_feeds", "[]"), setting(db, "keywords", "ssd,monitor,smartphone,notebook,cuffie,router"),
    setting(db, "min_discount", "15"), setting(db, "max_deals", "3"), setting(db, "chat_webhook_enc", "")
  ]);
  return {
    feeds: safeJson(feeds, []), keywords, minDiscount: clamp(minDiscount, 0, 99),
    maxDeals: clamp(maxDeals, 1, 8), chatWebhook: encryptedWebhook ? await decryptSecret(env, encryptedWebhook) : ""
  };
}
function safeJson(value, fallback) { try { return JSON.parse(value); } catch { return fallback; } }
function cleanHtml(value = "") {
  return String(value).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/\s+/g, " ").trim();
}
function xmlTag(block, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "i");
  return block.match(re)?.[1]?.trim() || "";
}
function xmlLink(block) {
  const text = xmlTag(block, "link");
  if (text) return cleanHtml(text);
  const href = block.match(/<link\b[^>]*\bhref=["']([^"']+)["'][^>]*\/?\s*>/i)?.[1];
  return href || "";
}
function parsePrice(value) {
  const compact = String(value).replace(/\s/g, "");
  const m = compact.match(/(?:€|EUR)?(\d{1,5}(?:[.,]\d{1,2})?)(?:€|EUR)/i);
  if (!m) return null;
  const normalized = m[1].includes(",") ? m[1].replace(/\./g, "").replace(",", ".") : m[1];
  const num = Number(normalized);
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : null;
}
function pricesFrom(text) {
  const values = [...String(text).matchAll(/(?:€\s*)?(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|EUR)/gi)]
    .map(x => parsePrice(`${x[1]} EUR`)).filter(Boolean);
  return values.slice(0, 2);
}
function hostName(url) {
  try { return new URL(url).hostname.replace(/^www\./, "").split(".").slice(-2, -1)[0] || "Negozio"; }
  catch { return "Negozio"; }
}
function parseFeed(xml, feedUrl) {
  const blocks = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map(x => x[0]);
  const entries = blocks.length ? blocks : [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map(x => x[0]);
  return entries.slice(0, MAX_ITEMS_PER_FEED).map(block => {
    const title = cleanHtml(xmlTag(block, "title"));
    const url = xmlLink(block);
    const description = cleanHtml(xmlTag(block, "description") || xmlTag(block, "summary") || xmlTag(block, "content:encoded") || xmlTag(block, "content"));
    if (!title || !url || !/^https:\/\//i.test(url)) return null;
    const ps = pricesFrom(`${title} ${description}`);
    const currentPrice = ps.length ? ps.at(-1) : null;
    const oldPrice = ps.length > 1 ? ps[0] : null;
    const discountPercentage = currentPrice && oldPrice && oldPrice > currentPrice
      ? Math.round((1 - currentPrice / oldPrice) * 100) : null;
    return { title: title.slice(0, 240), url, store: hostName(url), currentPrice, oldPrice,
      discountPercentage, source: feedUrl, timestamp: isoNow() };
  }).filter(x => x && x.currentPrice !== null);
}
async function fetchDeals(feeds) {
  const list = feeds.filter(x => typeof x === "string" && /^https:\/\//i.test(x)).slice(0, MAX_FEEDS);
  const fetched = await Promise.allSettled(list.map(async url => {
    const response = await fetch(url, { headers: { "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml", "User-Agent": "FogLabs-DealRadar/2.0" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Feed ${response.status}`);
    const xml = (await response.text()).slice(0, 250_000);
    return parseFeed(xml, url);
  }));
  return fetched.flatMap(x => x.status === "fulfilled" ? x.value : (console.warn("Feed RSS non disponibile", String(x.reason)), []));
}
function keywordsMatch(title, keywords) {
  const terms = String(keywords || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  return !terms.length || terms.some(term => title.toLowerCase().includes(term));
}
async function productId(url) { return sha256(url.split("?")[0].replace(/\/$/, "")); }
async function storeObservation(db, deal) {
  const id = await productId(deal.url);
  const old = await db.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
  await db.prepare(`INSERT INTO products(id,title,store,url,source,current_price,old_price,discount_pct,last_seen_at,last_analyzed_price,last_notified_price,last_notified_at,verdict)
    VALUES(?,?,?,?,?,?,?,?,?,NULL,NULL,NULL,'')
    ON CONFLICT(id) DO UPDATE SET title=excluded.title,store=excluded.store,source=excluded.source,current_price=excluded.current_price,
    old_price=excluded.old_price,discount_pct=excluded.discount_pct,last_seen_at=excluded.last_seen_at`)
    .bind(id, deal.title, deal.store, deal.url, deal.source, deal.currentPrice, deal.oldPrice, deal.discountPercentage, deal.timestamp).run();
  const last = await db.prepare("SELECT price FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 1").bind(id).first();
  if (!last || Number(last.price) !== Number(deal.currentPrice)) {
    await db.prepare("INSERT INTO price_history(product_id,price,recorded_at) VALUES(?,?,?)").bind(id, deal.currentPrice, deal.timestamp).run();
  }
  const historyRows = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(id).all();
  return { id, old, history: (historyRows.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at })) };
}
async function listProviders(db, env, includeSecrets = false) {
  const rows = await db.prepare("SELECT * FROM ai_providers ORDER BY priority ASC, updated_at ASC").all();
  const providers = [];
  for (const row of rows.results || []) {
    providers.push({
      id: row.id, name: row.name, kind: row.kind, kindLabel: ({ aihorde: "AI Horde", cloudflare_ai: "Cloudflare Workers AI", openai_compatible: "API compatibile OpenAI" })[row.kind] || row.kind,
      baseUrl: row.base_url, model: row.model, enabled: !!row.enabled, priority: row.priority,
      hasApiKey: !!row.encrypted_api_key,
      apiKey: includeSecrets && row.encrypted_api_key ? await decryptSecret(env, row.encrypted_api_key) : "",
      encrypted_api_key: row.encrypted_api_key
    });
  }
  return providers;
}
function buildPrompt(deal, history) {
  const trail = history.slice(-12).map(x => `${String(x.timestamp).slice(0, 10)}: €${x.price}`).join("; ") || "nessuno storico precedente";
  return `Valuta questa offerta e-commerce in italiano, in massimo 55 parole. Non inventare dati e non dichiarare un minimo storico se non dimostrato. Distingui prezzo precedente del feed e storico realmente osservato.\nProdotto: ${deal.title}\nNegozio: ${deal.store}\nPrezzo attuale: €${deal.currentPrice}\nPrezzo precedente dichiarato: ${deal.oldPrice ?? "non disponibile"}\nSconto dichiarato: ${deal.discountPercentage ?? "non verificabile"}%\nStorico osservato: ${trail}\nConcludi con una valutazione prudente e invita a verificare spedizione e prezzo finale.`;
}
async function runSyncProvider(env, provider, prompt) {
  if (provider.kind === "cloudflare_ai") {
    if (!env.AI) throw new Error("Binding AI non presente sul Worker.");
    if (!provider.model) throw new Error("Imposta un modello Cloudflare Workers AI.");
    const result = await env.AI.run(provider.model, { messages: [{ role: "user", content: prompt }], max_tokens: 140, temperature: 0.25 });
    const out = result?.response || result?.result || result?.text || "";
    if (!String(out).trim()) throw new Error("Workers AI non ha restituito testo.");
    return String(out).trim().slice(0, 900);
  }
  if (provider.kind === "openai_compatible") {
    if (!provider.baseUrl || !provider.model) throw new Error("URL e modello sono obbligatori.");
    const base = provider.baseUrl.replace(/\/+$/, "");
    const endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
    const headers = { "content-type": "application/json" };
    const key = provider.apiKey || "";
    if (key) headers.authorization = `Bearer ${key}`;
    const response = await fetch(endpoint, { method: "POST", headers, body: JSON.stringify({ model: provider.model, messages: [{ role: "user", content: prompt }], max_tokens: 140, temperature: 0.25 }), signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error(`API ${response.status}`);
    const data = await response.json();
    const out = data?.choices?.[0]?.message?.content;
    if (!out) throw new Error("Risposta chat completions vuota.");
    return String(out).trim().slice(0, 900);
  }
  throw new Error("Provider non sincrono.");
}
async function submitHorde(env, provider, prompt) {
  const apiKey = provider.apiKey || DEFAULT_ANON_KEY;
  const body = { prompt, params: { n: 1, max_length: 180, temperature: 0.35, top_p: 0.9 }, trusted_workers: false, allow_downgrade: true };
  if (provider.model) body.models = [provider.model];
  const response = await fetch(`${HORDE_URL}/v2/generate/text/async`, {
    method: "POST", headers: { "content-type": "application/json", apikey: apiKey, "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error(`AI Horde ${response.status}`);
  const data = await response.json();
  if (!data.id) throw new Error("AI Horde non ha restituito un job ID.");
  return data.id;
}
async function pollHorde(env, provider, jobId) {
  const response = await fetch(`${HORDE_URL}/v2/generate/text/status/${encodeURIComponent(jobId)}`, {
    headers: { "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" },
    signal: AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(`AI Horde status ${response.status}`);
  return response.json();
}
function safeVerdict(deal, history) {
  const lowest = history.length ? Math.min(...history.map(x => Number(x.price))) : deal.currentPrice;
  const isLow = deal.currentPrice <= lowest;
  return isLow
    ? "Il prezzo coincide con il minimo tra i rilevamenti raccolti finora. È un segnale interessante, ma lo storico è limitato ai dati osservati dal radar. Controlla spedizione e prezzo finale."
    : "Lo sconto è dichiarato dal feed, ma i rilevamenti disponibili non dimostrano un minimo storico. Confronta il prezzo finale e le spese di spedizione prima di valutarne la convenienza.";
}
function chartUrl(history) {
  const points = history.slice(-16);
  const config = { type: "line", data: { labels: points.map(x => String(x.timestamp).slice(0, 10)), datasets: [{ label: "Prezzo EUR", data: points.map(x => x.price), borderColor: "#466c4e", fill: false, tension: 0.2 }] }, options: { plugins: { legend: { display: false } }, scales: { y: { beginAtZero: false } } } };
  return `https://quickchart.io/chart?width=750&height=300&format=png&c=${encodeURIComponent(JSON.stringify(config))}`;
}
function escapeChat(s) { return String(s ?? "").replace(/[&<>\"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]); }
async function sendChat(webhook, deal, history, verdict) {
  if (!webhook) return false;
  const body = { cardsV2: [{ cardId: "foglabs-deal", card: {
    header: { title: `Nuova offerta · ${deal.store}`, subtitle: deal.discountPercentage == null ? "Prezzo rilevato" : `Sconto dichiarato -${deal.discountPercentage}%` },
    sections: [{ widgets: [
      { textParagraph: { text: `<b>${escapeChat(deal.title)}</b>` } },
      { decoratedText: { topLabel: "Prezzo attuale", text: `<b>${new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(deal.currentPrice)}</b>` } },
      { decoratedText: { topLabel: "Prezzo precedente dal feed", text: deal.oldPrice == null ? "Non indicato" : new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(deal.oldPrice) } },
      { textParagraph: { text: `<b>Analisi IA</b><br>${escapeChat(verdict)}` } },
      { image: { imageUrl: chartUrl(history), altText: "Storico prezzi rilevati da FogLabs" } },
      { buttonList: { buttons: [{ text: "Vai all'offerta", onClick: { openLink: { url: deal.url } } }] } }
    ] }]
  } }] };
  const response = await fetch(webhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Google Chat webhook ${response.status}`);
  return true;
}
async function finishAnalysis(env, db, payload, verdict) {
  const deal = payload.deal;
  await db.prepare("UPDATE products SET last_analyzed_price=?, verdict=? WHERE id=?").bind(deal.currentPrice, verdict, deal.id).run();
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) return { sent: false, reason: "webhook_not_configured" };
  try {
    const historyRows = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(deal.id).all();
    const history = (historyRows.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at }));
    await sendChat(cfg.chatWebhook, { ...deal, currentPrice: Number(deal.currentPrice) }, history, verdict);
    await db.prepare("UPDATE products SET last_notified_price=?, last_notified_at=? WHERE id=?").bind(deal.currentPrice, isoNow(), deal.id).run();
    return { sent: true };
  } catch (error) {
    console.warn("Notifica Google Chat non inviata:", error);
    return { sent: false, reason: "webhook_error" };
  }
}
async function providerForId(db, env, id) {
  const rows = await listProviders(db, env, true);
  return rows.find(p => p.id === id) || null;
}

async function testProviderConnection(env, db, id) {
  const provider = await providerForId(db, env, id);
  if (!provider) throw new Error("Provider non trovato.");
  if (!provider.enabled) throw new Error("Attiva lo slot prima di testarlo.");
  if (provider.kind === "aihorde") {
    const response = await fetch(`${HORDE_URL}/v2/status/models?type=text`, { headers: { "Client-Agent": "FogLabsDealRadar:2.0:cloudflare-worker" }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`AI Horde risponde con HTTP ${response.status}.`);
    const models = await response.json();
    const ready = Array.isArray(models) ? models.filter(x => Number(x.count) > 0).length : 0;
    return { ok: true, message: `API Horde raggiungibile. Modelli testuali con worker online: ${ready}. La generazione anonima può comunque restare in coda.` };
  }
  const result = await runSyncProvider(env, provider, "Rispondi esclusivamente con: OK");
  return { ok: true, message: `Connessione riuscita. Risposta: ${String(result).slice(0, 120)}` };
}
async function testGoogleChat(env, db) {
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) throw new Error("Configura prima il webhook Google Chat.");
  const payload = { cardsV2: [{ cardId: "foglabs-test", card: {
    header: { title: "FogLabs Deal Radar", subtitle: "Test di connessione" },
    sections: [{ widgets: [
      { textParagraph: { text: "<b>Connessione completata.</b><br>Il webhook Google Chat è configurato correttamente." } },
      { decoratedText: { topLabel: "Stato", text: "ONLINE" } }
    ] }]
  } }] };
  const response = await fetch(cfg.chatWebhook, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(`Google Chat ha risposto con HTTP ${response.status}.`);
  return { ok: true, message: "Messaggio di test inviato allo spazio Google Chat." };
}

async function evaluateDeal(env, db, deal, history, allProviders, allowHorde = true) {
  const payload = { deal, history };
  const prompt = buildPrompt(deal, history);
  for (const provider of allProviders.filter(p => p.enabled).sort((a,b) => a.priority-b.priority)) {
    try {
      if (provider.kind === "aihorde") {
        if (!allowHorde) continue;
        const jobId = await submitHorde(env, provider, prompt);
        const id = crypto.randomUUID();
        await db.prepare(`INSERT INTO ai_jobs(id,product_id,provider_id,provider_priority,job_id,status,payload_json,created_at,updated_at)
          VALUES(?,?,?,?,?,'waiting',?,?,?)`).bind(id, deal.id, provider.id, provider.priority, jobId, JSON.stringify(payload), isoNow(), isoNow()).run();
        return { queued: true };
      }
      const verdict = await runSyncProvider(env, provider, prompt);
      return { ...(await finishAnalysis(env, db, payload, verdict)), queued: false };
    } catch (error) {
      console.warn(`Provider ${provider.name} non disponibile:`, String(error));
    }
  }
  return { ...(await finishAnalysis(env, db, payload, safeVerdict(deal, history))), queued: false, fallback: true };
}
async function pollJobs(env, db, providers) {
  const rows = await db.prepare("SELECT * FROM ai_jobs WHERE status='waiting' ORDER BY created_at ASC LIMIT ?").bind(MAX_QUEUE_PER_RUN).all();
  let completed = 0, waiting = 0, failed = 0, sent = 0;
  for (const row of rows.results || []) {
    const provider = await providerForId(db, env, row.provider_id);
    const payload = safeJson(row.payload_json, null);
    if (!provider || !payload) {
      await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run(); failed++; continue;
    }
    try {
      const status = await pollHorde(env, provider, row.job_id);
      if (status.done && status.generations?.[0]?.text) {
        const result = await finishAnalysis(env, db, payload, String(status.generations[0].text).trim().slice(0, 900));
        await db.prepare("UPDATE ai_jobs SET status='done',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        completed++; if (result.sent) sent++; continue;
      }
      const age = Date.now() - new Date(row.created_at).getTime();
      if (status.faulted || age > 12 * 60 * 1000) {
        const fallbacks = providers.filter(p => p.enabled && p.id !== row.provider_id && p.kind !== "aihorde").sort((a,b)=>a.priority-b.priority);
        let verdict = "";
        for (const fallback of fallbacks) {
          try { verdict = await runSyncProvider(env, fallback, buildPrompt(payload.deal, payload.history)); break; }
          catch (error) { console.warn(`Fallback ${fallback.name}:`, String(error)); }
        }
        const result = await finishAnalysis(env, db, payload, verdict || safeVerdict(payload.deal, payload.history));
        await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        failed++; if (result.sent) sent++;
      } else waiting++;
    } catch (error) {
      const age = Date.now() - new Date(row.created_at).getTime();
      if (age > 12 * 60 * 1000) {
        const result = await finishAnalysis(env, db, payload, safeVerdict(payload.deal, payload.history));
        await db.prepare("UPDATE ai_jobs SET status='failed',updated_at=? WHERE id=?").bind(isoNow(), row.id).run();
        failed++; if (result.sent) sent++;
      } else waiting++;
      console.warn("Polling AI Horde:", String(error));
    }
  }
  return { completed, waiting, failed, sent };
}
async function retryUnsent(db, env, limit = 4) {
  const cfg = await getConfig(db, env);
  if (!cfg.chatWebhook) return 0;
  const rows = await db.prepare(`SELECT * FROM products WHERE verdict<>'' AND last_analyzed_price=current_price
    AND (last_notified_price IS NULL OR last_notified_price>current_price) ORDER BY last_seen_at DESC LIMIT ?`).bind(limit).all();
  let sent = 0;
  for (const row of rows.results || []) {
    try {
      const h = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(row.id).all();
      const history = (h.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at }));
      const deal = { id: row.id, title: row.title, store: row.store, url: row.url, currentPrice: row.current_price, oldPrice: row.old_price, discountPercentage: row.discount_pct };
      await sendChat(cfg.chatWebhook, deal, history, row.verdict);
      await db.prepare("UPDATE products SET last_notified_price=current_price,last_notified_at=? WHERE id=?").bind(isoNow(), row.id).run(); sent++;
    } catch (error) { console.warn("Retry Chat:", String(error)); }
  }
  return sent;
}
async function scan(env) {
  const db = env.DB;
  await ensureSchema(db);
  const cfg = await getConfig(db, env);
  const providers = await listProviders(db, env, true);
  const jobReport = await pollJobs(env, db, providers);
  const rawFound = await fetchDeals(cfg.feeds);
  const found = [...new Map(rawFound.map(item => [item.url.split("?")[0], item])).values()];
  const trackable = found.filter(d => keywordsMatch(d.title, cfg.keywords)).slice(0, MAX_TRACKED_PER_RUN);
  const tracked = [];
  let errors = 0;
  for (const item of trackable) {
    try {
      const stored = await storeObservation(db, item);
      tracked.push({ deal: { ...item, id: stored.id }, stored });
    } catch (error) { errors++; console.warn("Storico prodotto non aggiornato:", String(error)); }
  }
  const candidates = tracked.filter(x => x.deal.discountPercentage !== null && x.deal.discountPercentage >= cfg.minDiscount);
  let queued = 0, analyzed = 0, sent = jobReport.sent, skipped = 0, hordeSubmitted = 0;
  const openHordeJob = await db.prepare("SELECT COUNT(*) AS n FROM ai_jobs WHERE status='waiting'").first();
  const canSubmitHorde = Number(openHordeJob?.n || 0) < 1;
  let hordeOpportunityUsed = false;
  for (const candidate of candidates.slice(0, cfg.maxDeals)) {
    try {
      const deal = candidate.deal;
      const stored = candidate.stored;
      const existing = stored.old;
      if (existing?.last_analyzed_price != null && Number(existing.last_analyzed_price) === Number(deal.currentPrice)) { skipped++; continue; }
      if (existing?.last_notified_price != null && Number(deal.currentPrice) >= Number(existing.last_notified_price)) { skipped++; continue; }
      const pending = await db.prepare("SELECT id FROM ai_jobs WHERE product_id=? AND status IN ('waiting','queued') LIMIT 1").bind(deal.id).first();
      if (pending) { skipped++; continue; }
      const hasSyncFallback = providers.some(p => p.enabled && p.kind !== "aihorde");
      if (!canSubmitHorde && !hasSyncFallback && providers.some(p => p.enabled && p.kind === "aihorde")) { skipped++; continue; }
      const result = await evaluateDeal(env, db, deal, stored.history, providers, canSubmitHorde && !hordeOpportunityUsed && hordeSubmitted < MAX_QUEUE_PER_RUN);
      hordeOpportunityUsed = true;
      if (result.queued) { queued++; hordeSubmitted++; }
      else { analyzed++; if (result.sent) sent++; }
    } catch (error) { errors++; console.error("Deal processing error", error); }
  }
  sent += await retryUnsent(db, env, 3);
  const report = { ok: true, scanned: found.length, tracked: tracked.length, qualified: candidates.length, queued, analyzed, sent, skipped, errors, pending: jobReport.waiting, timestamp: isoNow() };
  await saveSetting(db, "last_run", JSON.stringify(report));
  return report;
}
async function getStatus(db) { return safeJson(await setting(db, "last_run", "null"), null); }

async function loginRateLimit(db, request, failed) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const ipHash = await sha256(ip);
  const now = Date.now();
  const row = await db.prepare("SELECT * FROM login_throttle WHERE ip_hash=?").bind(ipHash).first();
  if (row && row.blocked_until > now) return { blocked: true, retryAfter: Math.ceil((row.blocked_until - now) / 1000) };
  if (!failed) { await db.prepare("DELETE FROM login_throttle WHERE ip_hash=?").bind(ipHash).run(); return { blocked: false }; }
  const withinWindow = row && now - row.window_start < 15 * 60 * 1000;
  const failures = withinWindow ? row.failures + 1 : 1;
  const windowStart = withinWindow ? row.window_start : now;
  const blockedUntil = failures >= 8 ? now + 15 * 60 * 1000 : 0;
  await db.prepare(`INSERT INTO login_throttle(ip_hash,failures,window_start,blocked_until) VALUES(?,?,?,?)
    ON CONFLICT(ip_hash) DO UPDATE SET failures=excluded.failures,window_start=excluded.window_start,blocked_until=excluded.blocked_until`)
    .bind(ipHash, failures, windowStart, blockedUntil).run();
  return { blocked: !!blockedUntil, retryAfter: blockedUntil ? 900 : 0 };
}
async function authResponse(request, env, db) {
  if (!env.DASHBOARD_PASSWORD) return json({ error: "Imposta prima il secret DASHBOARD_PASSWORD nelle impostazioni del Worker." }, 503);
  const body = await request.json().catch(() => ({}));
  const valid = await constantTimeStringEqual(String(body.password || ""), env.DASHBOARD_PASSWORD);
  const rate = await loginRateLimit(db, request, !valid);
  if (rate.blocked) return json({ error: "Troppi tentativi. Riprova più tardi.", retryAfter: rate.retryAfter }, 429);
  if (!valid) return json({ error: "Password non corretta." }, 401);
  return json({ ok: true }, 200, { "set-cookie": sessionCookie(await createSession(env)) });
}
function validateHttpsUrl(value, label) {
  let url;
  try { url = new URL(value); } catch { throw new Error(`${label}: URL non valido.`); }
  if (url.protocol !== "https:" || url.username || url.password) throw new Error(`${label}: è richiesto un URL HTTPS senza credenziali incorporate.`);
  return url.toString().replace(/\/$/, "");
}
async function providersApi(request, env, db) {
  if (request.method === "GET") {
    const providers = await listProviders(db, env, false);
    return json({ providers: providers.map(({ encrypted_api_key, apiKey, ...p }) => p) });
  }
  if (request.method === "POST") {
    const body = await request.json();
    let kind = body.kind;
    if (!["aihorde", "cloudflare_ai", "openai_compatible"].includes(kind)) return json({ error: "Tipo provider non supportato." }, 400);
    const id = body.id || crypto.randomUUID();
    if (id === "aihorde-public") kind = "aihorde";
    const name = String(body.name || "").trim().slice(0, 60);
    const model = String(body.model || "").trim().slice(0, 180);
    const enabled = body.enabled ? 1 : 0;
    const priority = clamp(body.priority, 1, 99);
    if (!name) return json({ error: "Inserisci un nome per lo slot." }, 400);
    if (kind === "cloudflare_ai" && enabled && !model) return json({ error: "Inserisci il model ID di Workers AI." }, 400);
    let baseUrl = "";
    if (kind === "aihorde") baseUrl = HORDE_URL;
    if (kind === "openai_compatible") {
      if (!body.baseUrl) return json({ error: "Inserisci l'URL base HTTPS del provider." }, 400);
      try { baseUrl = validateHttpsUrl(String(body.baseUrl).trim(), "URL API"); }
      catch (error) { return json({ error: error.message }, 400); }
    }
    const previous = await db.prepare("SELECT encrypted_api_key FROM ai_providers WHERE id=?").bind(id).first();
    let encryptedKey = previous?.encrypted_api_key || null;
    if (String(body.apiKey || "").trim()) encryptedKey = await encryptSecret(env, String(body.apiKey).trim());
    await db.prepare(`INSERT INTO ai_providers(id,name,kind,base_url,model,enabled,priority,encrypted_api_key,updated_at)
      VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,kind=excluded.kind,base_url=excluded.base_url,
      model=excluded.model,enabled=excluded.enabled,priority=excluded.priority,encrypted_api_key=excluded.encrypted_api_key,updated_at=excluded.updated_at`)
      .bind(id, name, kind, baseUrl, model, enabled, priority, encryptedKey, isoNow()).run();
    return json({ ok: true, id });
  }
  return json({ error: "Metodo non consentito." }, 405);
}
async function settingsApi(request, env, db) {
  if (request.method === "GET") {
    const cfg = await getConfig(db, env);
    const encryptedWebhook = await setting(db, "chat_webhook_enc", "");
    return json({ feeds: cfg.feeds, keywords: cfg.keywords, minDiscount: cfg.minDiscount, maxDeals: cfg.maxDeals, chatWebhookConfigured: !!encryptedWebhook });
  }
  if (request.method === "POST") {
    const body = await request.json();
    const feeds = String(body.feeds || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    if (feeds.length > MAX_FEEDS) return json({ error: `Puoi configurare al massimo ${MAX_FEEDS} feed.` }, 400);
    let normalized;
    try { normalized = feeds.map(x => validateHttpsUrl(x, "Feed RSS")); }
    catch (error) { return json({ error: error.message }, 400); }
    const keywords = String(body.keywords || "").slice(0, 500);
    const minDiscount = clamp(body.minDiscount, 0, 99);
    const maxDeals = clamp(body.maxDeals, 1, 8);
    await Promise.all([
      saveSetting(db, "rss_feeds", JSON.stringify([...new Set(normalized)])),
      saveSetting(db, "keywords", keywords), saveSetting(db, "min_discount", String(minDiscount)),
      saveSetting(db, "max_deals", String(maxDeals))
    ]);
    if (body.clearWebhook) await saveSetting(db, "chat_webhook_enc", "");
    else if (String(body.chatWebhook || "").trim()) {
      let url;
      try { url = new URL(String(body.chatWebhook).trim()); }
      catch { return json({ error: "URL webhook Google Chat non valido." }, 400); }
      if (url.protocol !== "https:" || url.hostname !== "chat.googleapis.com") return json({ error: "Inserisci un webhook Google Chat HTTPS valido su chat.googleapis.com." }, 400);
      await saveSetting(db, "chat_webhook_enc", await encryptSecret(env, url.toString()));
    }
    return json({ ok: true });
  }
  return json({ error: "Metodo non consentito." }, 405);
}
async function dealsApi(db) {
  const rows = await db.prepare("SELECT * FROM products ORDER BY last_seen_at DESC LIMIT 100").all();
  const deals = [];
  for (const row of rows.results || []) {
    const h = await db.prepare("SELECT price,recorded_at FROM price_history WHERE product_id=? ORDER BY id DESC LIMIT 30").bind(row.id).all();
    deals.push({ id: row.id, title: row.title, store: row.store, url: row.url, currentPrice: row.current_price,
      oldPrice: row.old_price, discountPercentage: row.discount_pct, verdict: row.verdict,
      lastSeenAt: row.last_seen_at, history: (h.results || []).reverse().map(x => ({ price: x.price, timestamp: x.recorded_at })) });
  }
  const count = await db.prepare("SELECT COUNT(*) AS n FROM products").first();
  return json({ deals, stats: { products: count?.n || 0 } });
}

async function route(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/" && request.method === "GET") return new Response(DASHBOARD_HTML, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "same-origin" } });
  if (url.pathname === "/favicon.ico") return new Response(null, { status: 204 });
  if (!url.pathname.startsWith("/api/")) return textResponse("Not found", 404);
  let db;
  try { db = env.DB; await ensureSchema(db); }
  catch (error) { return json({ error: `D1 non pronto: ${error.message}` }, 503); }

  if (url.pathname === "/api/health" && request.method === "GET") return json({ ok: true, service: "FogLabs Deal Radar Cloudflare Edition", database: "connected", time: isoNow() });
  if (url.pathname === "/api/login" && request.method === "POST") {
    if (!requireSameOrigin(request)) return json({ error: "Origine non valida." }, 403);
    return authResponse(request, env, db);
  }
  if (url.pathname === "/api/session" && request.method === "GET") return json({ authenticated: await verifySession(request, env) });
  if (url.pathname === "/api/logout" && request.method === "POST") return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });

  // Endpoint riservato al Cron Worker Cloudflare opzionale.
  if (url.pathname === "/api/cron/run" && request.method === "POST") {
    const expected = String(env.CRON_SECRET || "");
    const supplied = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!expected || !await constantTimeStringEqual(supplied, expected)) {
      return json({ error: "Unauthorized" }, 401);
    }
    try { return json(await scan(env)); }
    catch (error) { console.error("Cron endpoint error", error); return json({ error: "Scansione non riuscita." }, 500); }
  }

  if (!await verifySession(request, env)) return json({ error: "Sessione scaduta. Accedi di nuovo." }, 401);
  if (request.method !== "GET" && request.method !== "HEAD" && !requireSameOrigin(request)) return json({ error: "Origine non valida." }, 403);

  if (url.pathname === "/api/providers") return providersApi(request, env, db);
  if (url.pathname === "/api/providers/test" && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    try { return json(await testProviderConnection(env, db, String(body.id || ""))); }
    catch (error) { return json({ error: error.message }, 400); }
  }
  if (url.pathname === "/api/chat/test" && request.method === "POST") {
    try { return json(await testGoogleChat(env, db)); }
    catch (error) { return json({ error: error.message }, 400); }
  }
  if (url.pathname.startsWith("/api/providers/") && request.method === "DELETE") {
    const id = decodeURIComponent(url.pathname.split("/").at(-1));
    if (id === "aihorde-public") return json({ error: "Lo slot AI Horde pubblico preconfigurato non può essere eliminato; puoi disattivarlo." }, 400);
    await db.prepare("DELETE FROM ai_providers WHERE id=?").bind(id).run(); return json({ ok: true });
  }
  if (url.pathname === "/api/settings") return settingsApi(request, env, db);
  if (url.pathname === "/api/deals" && request.method === "GET") return dealsApi(db);
  if (url.pathname === "/api/status" && request.method === "GET") return json({ lastRun: await getStatus(db) });
  if (url.pathname === "/api/run-now" && request.method === "POST") {
    try { return json(await scan(env)); } catch (error) { console.error(error); return json({ error: `Scansione non riuscita: ${error.message}` }, 500); }
  }
  return json({ error: "Endpoint non trovato." }, 404);
}

export default {
  async fetch(request, env) {
    try { return await route(request, env); }
    catch (error) { console.error("Worker error", error); return json({ error: "Errore interno del Worker." }, 500); }
  },
  async scheduled(controller, env, ctx) {
    ctx.waitUntil((async () => {
      try { await scan(env); }
      catch (error) { console.error("Cron scan error", error); }
    })());
  }
};


/**
 * Adapter Cloudflare Pages:
 * - dashboard UI: /deal-radar
 * - API: /api/deal-radar/*
 * - the rest of the existing Pages site is not handled by this app.
 */
export async function handlePagesRequest(request, env) {
  try {
    const url = new URL(request.url);
    const originalPath = url.pathname;
    let normalizedPath;

    if (originalPath === "/deal-radar" || originalPath.startsWith("/deal-radar/")) {
      normalizedPath = originalPath.slice("/deal-radar".length) || "/";
    } else if (originalPath === "/api/deal-radar" || originalPath.startsWith("/api/deal-radar/")) {
      normalizedPath = "/api" + originalPath.slice("/api/deal-radar".length);
    } else {
      return textResponse("Not found", 404);
    }

    url.pathname = normalizedPath;
    const normalizedRequest = new Request(url.toString(), request);
    const response = await route(normalizedRequest, env);

    // Repoint dashboard calls to the isolated Pages API namespace.
    if (normalizedPath === "/" && request.method === "GET" && response.headers.get("content-type")?.includes("text/html")) {
      const html = (await response.text()).replaceAll("/api/", "/api/deal-radar/");
      const headers = new Headers(response.headers);
      headers.set("content-length", String(new TextEncoder().encode(html).length));
      return new Response(html, { status: response.status, statusText: response.statusText, headers });
    }
    return response;
  } catch (error) {
    console.error("Pages Function error", error);
    return json({ error: "Errore interno di FogLabs Deal Radar." }, 500);
  }
}
