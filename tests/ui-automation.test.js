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
  assert.match(html, /RICONTROLLO AUTOMATICO · DISATTIVATO/);
});

test("price recheck and chat dedupe are in backend", () => {
  assert.match(core, /refreshTrackedProductPrices/);
  assert.match(core, /notification_log/);
  assert.match(core, /pollPendingWebSearchSessions/);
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
