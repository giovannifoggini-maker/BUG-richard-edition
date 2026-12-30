import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/deal-radar/index.html", import.meta.url), "utf8");
const core = await readFile(new URL("../lib/deal-radar-core.js", import.meta.url), "utf8");

test("providerList exists before provider rendering", () => {
  assert.match(html, /id="providerList"/);
});

test("key buttons have working handlers", () => {
  for (const id of ["sourceSearchBtn", "providerClearBtn", "testHordeBtn", "checkWebSearchBtn", "checkFeedsBtn", "runBtn", "reloadBtn", "testChatBtn"]) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  for (const handler of ["searchForm", "providerForm", "settingsForm", "runBtn", "reloadBtn", "testChatBtn", "providerClearBtn"]) {
    assert.ok(html.includes(`$('${handler}')`), `Handler missing for ${handler}`);
  }
});

test("automatic Google Chat option is exposed and saved", () => {
  assert.match(html, /id="autoChatEnabled"/);
  assert.match(html, /autoChat:\$\('autoChatEnabled'\)\.checked/);
  assert.match(core, /auto_chat_notifications/);
});

test("automatic refresh and Cron scheduler are intentionally disabled", async () => {
  assert.doesNotMatch(core, /async scheduled\s*\(/);
  assert.doesNotMatch(core, /\/api\/cron\/run/);
  assert.match(html, /RICERCA AUTOMATICA PERIODICA · DISATTIVATA/);
});

test("prices are current-search only: no historic refresh or price-change notifications", () => {
  assert.doesNotMatch(core, /refreshTrackedProductPrices/);
  assert.match(core, /notification_log/);
  assert.match(core, /pollPendingWebSearchSessions/);
  assert.match(core, /last_notified_price=NULL,last_price_check_at=NULL/);
  assert.doesNotMatch(core, /last_notified_price\s*[<>]=?\s*\?|last_analyzed_price\s*[<>]=?\s*\?/);
  assert.match(core, /sha256\(`\$\{productIdValue\}\|\$\{notificationType\}`\)/);
  assert.match(core, /VALUES\(\?,\?,0,\?,'pending',\?\)/);
  assert.doesNotMatch(core, /INSERT\s+INTO\s+price_history|SELECT[\s\S]+FROM\s+price_history/i);
  assert.doesNotMatch(core, /oldPrice|discountPercentage|chartUrl|history:\s*\[\]/);
});

test("tutti i riferimenti DOM statici usati dal pannello hanno un elemento HTML", () => {
  const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const refs = new Set([...html.matchAll(/\$\(['"]([^'"]+)['"]\)/g)].map(match => match[1]));
  const missing = [...refs].filter(id => !ids.has(id));
  assert.deepEqual(missing, []);
});

test("il pulsante di reset salva davvero i valori pubblici e rimuove la chiave privata", () => {
  assert.match(html, /clearApiKey:true/);
  assert.match(html, /providerClearBtn/);
  assert.match(core, /body\.clearApiKey === true/);
});
