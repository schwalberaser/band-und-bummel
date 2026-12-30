// tests/accountBackend.test.ts
//
// Prüft die Online-Konto-Erweiterung (Cloudflare Pages Functions + D1):
// - Backend-Dateien, Migration und Wrangler-Konfiguration sind vorhanden
// - Passwort-Hashing und Validierung funktionieren ohne Cloudflare-Laufzeit

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const readRoot = (rel: string) =>
  fs.readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");
const readPublic = (rel: string) => readRoot(`public/${rel}`);

test("Online-Konto: Cloudflare Functions, D1-Migration und Wrangler-Konfiguration", () => {
  const backendFiles = [
    "wrangler.toml",
    "migrations/0001_accounts.sql",
    "migrations/0002_rate_limits.sql",
    "migrations/0003_visits.sql",
    "functions/_lib/http.js",
    "functions/_lib/crypto.js",
    "functions/_lib/store.js",
    "functions/_lib/rateLimit.js",
    "functions/api/auth/register.js",
    "functions/api/auth/login.js",
    "functions/api/auth/logout.js",
    "functions/api/auth/me.js",
    "functions/api/auth/profile.js",
    "functions/api/auth/account.js",
    "functions/api/highscores.js",
    "functions/api/visits.js",
  ];
  for (const rel of backendFiles) {
    assert.ok(
      fs.existsSync(new URL(`../../${rel}`, import.meta.url)),
      `Backend-Datei fehlt: ${rel}`
    );
  }

  const sql = readRoot("migrations/0001_accounts.sql");
  assert.match(sql, /CREATE TABLE IF NOT EXISTS users/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS sessions/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS highscores/);
  assert.match(sql, /name_key TEXT NOT NULL UNIQUE/);

  const rateLimitSql = readRoot("migrations/0002_rate_limits.sql");
  assert.match(rateLimitSql, /CREATE TABLE IF NOT EXISTS rate_limits/);
  assert.match(rateLimitSql, /reset_at INTEGER NOT NULL/);

  const visitsSql = readRoot("migrations/0003_visits.sql");
  assert.match(visitsSql, /CREATE TABLE IF NOT EXISTS visits/);
  assert.match(visitsSql, /INSERT OR IGNORE INTO visits/);

  const wrangler = readRoot("wrangler.toml");
  assert.match(wrangler, /pages_build_output_dir\s*=\s*"site"/);
  assert.match(wrangler, /binding\s*=\s*"DB"/);
  assert.match(wrangler, /migrations_dir\s*=\s*"migrations"/);

  const login = readRoot("functions/api/auth/login.js");
  const register = readRoot("functions/api/auth/register.js");
  const account = readRoot("functions/api/auth/account.js");
  for (const source of [login, register, account]) {
    assert.match(source, /consumeRateLimit/);
    assert.match(source, /rateLimitResponse/);
  }

  const staticHeaders = readPublic("_headers");
  assert.match(
    staticHeaders,
    /Strict-Transport-Security: max-age=31536000; includeSubDomains/
  );
  const httpLib = readRoot("functions/_lib/http.js");
  assert.match(httpLib, /Strict-Transport-Security/);

  const pkg = JSON.parse(readRoot("package.json"));
  assert.ok(pkg.scripts["preview:pages"], "preview:pages-Skript fehlt");
  assert.ok(pkg.scripts["db:migrate:local"], "db:migrate:local-Skript fehlt");
  assert.ok(pkg.scripts["db:migrate:remote"], "db:migrate:remote-Skript fehlt");

  const html = readPublic("index.html");
  assert.match(html, /id="start-account"/);
  assert.match(html, /id="start-account-bierspitz"/);
  assert.match(html, /id="start-account-password"/);
  assert.match(html, /id="start-btn-account-login"/);
  assert.match(html, /id="start-btn-account-register"/);
  assert.match(html, /id="start-btn-account-logout"/);
  assert.match(html, /id="start-btn-account-manage"/);
  assert.match(html, /id="tab-account"/);
  assert.match(html, /id="panel-account"/);
  assert.match(html, /id="account-bierspitz"/);
  assert.match(html, /id="btn-account-login"/);
  assert.match(html, /id="btn-account-register"/);
  assert.match(html, /id="btn-account-logout"/);
  assert.match(html, /id="btn-account-delete"/);
  assert.match(html, /id="btn-open-account"/);

  const app = readPublic("app.js");
  assert.match(app, /\/api\/auth\/register/);
  assert.match(app, /\/api\/auth\/login/);
  assert.match(app, /\/api\/auth\/me/);
  assert.match(app, /\/api\/highscores/);
  assert.match(app, /credentials: "same-origin"/);
  assert.match(app, /function openAccountTab/);
  assert.match(app, /setActiveTab\("account"\)/);

  assert.match(html, /data-visitor-counter/);
  assert.match(html, /data-visitor-count/);
  assert.match(html, /Besucherzähler/);
  assert.match(html, /keine Cookies, kein Tracking/);
  assert.match(app, /\/api\/visits/);
  assert.match(app, /function initVisitorCounter/);
  assert.match(app, /sessionStorage\.getItem\("bb_visit_counted"\)/);
});

test("Besucherzähler: GET liest, POST zählt atomar und nur same-origin", async () => {
  // @ts-expect-error - JS-Modul aus functions/ ohne Typdeklaration
  const visits = await import("../../functions/api/visits.js");

  function createVisitsDb(initialCount: number) {
    let count = initialCount;
    return {
      get count() {
        return count;
      },
      prepare(sql: string) {
        const execute = async () => {
          if (/^\s*SELECT count FROM visits/i.test(sql)) return { count };
          if (/^\s*INSERT INTO visits/i.test(sql)) {
            count += 1;
            return { count };
          }
          throw new Error(`Unerwartetes SQL: ${sql}`);
        };
        return {
          first: () => execute(),
          bind: (..._args: unknown[]) => ({ first: () => execute() }),
        };
      },
    };
  }

  const baseUrl = "https://band-und-bummel.pages.dev/api/visits";

  const dbGet = createVisitsDb(41);
  const getResponse = await visits.onRequest({
    request: new Request(baseUrl, { method: "GET" }),
    env: { DB: dbGet },
  });
  assert.equal(getResponse.status, 200);
  assert.equal(getResponse.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await getResponse.json(), { count: 41 });
  assert.equal(dbGet.count, 41, "GET darf den Zähler nicht verändern");

  const dbPost = createVisitsDb(41);
  const postResponse = await visits.onRequest({
    request: new Request(baseUrl, {
      method: "POST",
      headers: { Origin: "https://band-und-bummel.pages.dev" },
    }),
    env: { DB: dbPost },
  });
  assert.equal(postResponse.status, 200);
  assert.deepEqual(await postResponse.json(), { count: 42 });
  assert.equal(dbPost.count, 42);

  const dbCross = createVisitsDb(41);
  const crossResponse = await visits.onRequest({
    request: new Request(baseUrl, {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    }),
    env: { DB: dbCross },
  });
  assert.equal(crossResponse.status, 403);
  assert.equal(dbCross.count, 41, "Fremde Herkunft darf nicht zählen");

  const dbPut = createVisitsDb(41);
  const putResponse = await visits.onRequest({
    request: new Request(baseUrl, { method: "PUT" }),
    env: { DB: dbPut },
  });
  assert.equal(putResponse.status, 405);
  assert.equal(putResponse.headers.get("Allow"), "GET, POST");
});

test("Online-Konto: Passwort-Hashing mit PBKDF2 und Verifikation", async () => {
  // @ts-expect-error - JS-Modul aus functions/ ohne Typdeklaration
  const cryptoLib = await import("../../functions/_lib/crypto.js");

  const hashA = await cryptoLib.hashPassword("geheim123");
  const hashB = await cryptoLib.hashPassword("geheim123");
  assert.match(hashA, /^pbkdf2-sha256\$100000\$/);
  assert.notEqual(hashA, hashB, "Jedes Passwort erhält ein eigenes Salt");
  assert.equal(await cryptoLib.verifyPassword("geheim123", hashA), true);
  assert.equal(await cryptoLib.verifyPassword("falsch123", hashA), false);
  assert.equal(await cryptoLib.verifyPassword("geheim123", "kaputt"), false);
});

test("Online-Konto: Eingabe-Normalisierung und Validierung", async () => {
  // @ts-expect-error - JS-Modul aus functions/ ohne Typdeklaration
  const store = await import("../../functions/_lib/store.js");

  assert.equal(store.normalizeBierspitz("  Hopfen   könig  "), "Hopfen könig");
  assert.equal(store.bierspitzKey("HopfenKönig"), "hopfenkönig");
  assert.equal(store.normalizeBund("  KSCV  "), "KSCV");
  assert.equal(store.validateBierspitz("A").ok, false);
  assert.equal(store.validateBierspitz("Hopfenkönig").ok, true);
  assert.equal(store.validatePassword("kurz").ok, false);
  assert.equal(store.validatePassword("geheim123").ok, true);
  assert.equal(
    store.validatePassword("x".repeat(129)).ok,
    false
  );
});

test("Online-Konto: Rate-Limit-Konfiguration und Meldungen", async () => {
  // @ts-expect-error - JS-Modul aus functions/ ohne Typdeklaration
  const rateLimit = await import("../../functions/_lib/rateLimit.js");

  assert.ok(rateLimit.RATE_LIMITS.loginPerAccount.max > 0);
  assert.ok(rateLimit.RATE_LIMITS.loginPerAccount.windowMs > 0);
  assert.ok(rateLimit.RATE_LIMITS.loginPerIp.max > 0);
  assert.ok(rateLimit.RATE_LIMITS.registerPerIp.max > 0);
  assert.ok(rateLimit.RATE_LIMITS.deletePerUser.max > 0);
  assert.equal(
    rateLimit.rateLimitMessage(30),
    "Zu viele Versuche. Bitte in 1 Minute erneut versuchen."
  );
  assert.equal(
    rateLimit.rateLimitMessage(61),
    "Zu viele Versuche. Bitte in 2 Minuten erneut versuchen."
  );
});
