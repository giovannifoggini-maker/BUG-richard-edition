import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../public/deal-radar/index.html", import.meta.url), "utf8");
const core = await readFile(new URL("../lib/deal-radar-core.js", import.meta.url), "utf8");
const sw = await readFile(new URL("../public/deal-radar/sw.js", import.meta.url), "utf8");

test("la dashboard mostra il login Macintosh all'avvio", () => {
  assert.match(html, /id="loginGate"/);
  assert.match(html, /id="loginForm"/);
  assert.match(html, /id="loginPassword"[^>]*type="password"/);
  assert.match(html, /checkAuthentication\(\);/);
  assert.doesNotMatch(html, /APP SENZA LOGIN|PANNELLO SENZA LOGIN/);
});

test("la sessione usa cookie HttpOnly, Secure e SameSite Strict", () => {
  assert.match(core, /HttpOnly; Secure; SameSite=Strict/);
  assert.match(core, /SESSION_TTL_SECONDS = 8 \* 60 \* 60/);
  assert.match(core, /crypto\.subtle\.sign\("HMAC"/);
  assert.match(core, /crypto\.subtle\.verify\(\s*"HMAC"/);
});

test("l'API protegge le route applicative ed espone solo status/login/logout", () => {
  assert.match(core, /\/api\/auth\/status/);
  assert.match(core, /\/api\/auth\/login/);
  assert.match(core, /\/api\/auth\/logout/);
  assert.match(core, /code: "AUTH_REQUIRED"/);
  assert.match(core, /DASHBOARD_PASSWORD/);
});

test("il login applica rate limiting via D1 login_throttle", () => {
  assert.match(core, /LOGIN_MAX_FAILURES = 5/);
  assert.match(core, /INSERT INTO login_throttle/);
  assert.match(core, /DELETE FROM login_throttle/);
});

test("la dashboard consente logout e richiede nuovamente la sessione", () => {
  assert.match(html, /id="logoutBtn"/);
  assert.match(html, /api\/deal-radar\/auth\/logout/);
  assert.match(html, /showLoginGate\('Sessione scaduta/);
});

test("la cache PWA viene aggiornata per rimuovere la vecchia pagina senza login", () => {
  assert.match(sw, /pwa-v5-login/);
  assert.match(sw, /url\.pathname\.startsWith\("\/api\/"\)/);
});

import { handlePagesRequest } from "../lib/deal-radar-core.js";

function fakeD1() {
  const throttle = new Map();
  return {
    prepare(sql) {
      let params = [];
      const statement = {
        bind(...values) { params = values; return statement; },
        async first() {
          if (sql.includes("SELECT value FROM app_meta")) return { value: "7" };
          if (sql.includes("SELECT failures,window_start,blocked_until FROM login_throttle")) return throttle.get(params[0]) || null;
          if (sql.includes("SELECT COUNT(*) AS n FROM products")) return { n: 0 };
          return null;
        },
        async all() { return { results: [] }; },
        async run() {
          if (sql.includes("INSERT INTO login_throttle")) {
            throttle.set(params[0], { ip_hash: params[0], failures: params[1], window_start: params[2], blocked_until: params[3] });
          }
          if (sql.includes("DELETE FROM login_throttle")) throttle.delete(params[0]);
          return { success: true };
        }
      };
      return statement;
    }
  };
}

const testEnv = () => ({
  DB: fakeD1(),
  DASHBOARD_PASSWORD: "Test-Password-For-FogLabs-2026",
  APP_ENCRYPTION_KEY: "a-secure-test-encryption-secret-that-is-long-enough-123456"
});

test("login reale: crea cookie firmato e lo status conferma la sessione", async () => {
  const env = testEnv();
  const origin = "https://foglabs-test.pages.dev";
  const login = await handlePagesRequest(new Request(`${origin}/api/deal-radar/auth/login`, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ password: env.DASHBOARD_PASSWORD })
  }), env);
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /Secure/);
  assert.match(cookie, /SameSite=Strict/);
  assert.match(cookie, /Max-Age=28800/);

  const status = await handlePagesRequest(new Request(`${origin}/api/deal-radar/auth/status`, {
    headers: { Cookie: cookie.split(";")[0] }
  }), env);
  const state = await status.json();
  assert.equal(state.authenticated, true);
  assert.equal(state.configured, true);
});

test("le API applicative rifiutano richieste senza sessione e accettano il cookie valido", async () => {
  const env = testEnv();
  const origin = "https://foglabs-test.pages.dev";
  const anonymous = await handlePagesRequest(new Request(`${origin}/api/deal-radar/deals`), env);
  assert.equal(anonymous.status, 401);

  const login = await handlePagesRequest(new Request(`${origin}/api/deal-radar/auth/login`, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ password: env.DASHBOARD_PASSWORD })
  }), env);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const authed = await handlePagesRequest(new Request(`${origin}/api/deal-radar/deals`, { headers: { Cookie: cookie } }), env);
  assert.equal(authed.status, 200);
  const data = await authed.json();
  assert.deepEqual(data.deals, []);
});

test("password errata non crea una sessione", async () => {
  const env = testEnv();
  const origin = "https://foglabs-test.pages.dev";
  const response = await handlePagesRequest(new Request(`${origin}/api/deal-radar/auth/login`, {
    method: "POST", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ password: "wrong-password-000" })
  }), env);
  assert.equal(response.status, 401);
  assert.equal(response.headers.get("set-cookie"), null);
});
