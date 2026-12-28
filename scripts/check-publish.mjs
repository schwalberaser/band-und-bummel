// scripts/check-publish.mjs
//
// Veröffentlichungs-Check für den gebauten Ordner site/.
// Prüft, dass alle Pflichtdateien vorliegen, keine unerwünschten externen
// Skript-CDNs eingebunden sind und die Impressums-Platzhalter ersetzt wurden.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const siteDir = path.join(projectRoot, "site");

const errors = [];
if (!fs.existsSync(siteDir)) {
  console.error("site/ fehlt. Bitte zuerst `npm run build:site` ausführen.");
  process.exit(1);
}

const requiredFiles = [
  "index.html",
  "styles.css",
  "app.js",
  "icons.js",
  "logo.png",
  "favicon-32.png",
  "apple-touch-icon.png",
  "icon-192.png",
  "icon-512.png",
  "icon-maskable-512.png",
  "tvc-zirkel.png",
  "manifest.webmanifest",
  "sw.js",
  "robots.txt",
  "_headers",
  "vendor/leaflet/leaflet.js",
  "vendor/leaflet/leaflet.css",
  "vendor/leaflet/LICENSE",
  "dist/src/gameLoop.js",
  "dist/src/geo.js",
  "dist/src/validateImport.js",
  "data/cities/index.json",
  "data/gameplay/glossary.json",
  "data/gameplay/etiquette_events.json",
  "data/gameplay/sources.json",
];
for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(siteDir, rel))) {
    errors.push(`Pflichtdatei fehlt: site/${rel}`);
  }
}

// Online-Konten: Cloudflare Pages Functions, D1-Migration und Wrangler-Konfiguration.
const backendFiles = [
  "wrangler.toml",
  "migrations/0001_accounts.sql",
  "migrations/0002_rate_limits.sql",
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
];
for (const rel of backendFiles) {
  if (!fs.existsSync(path.join(projectRoot, rel))) {
    errors.push(`Backend-Datei fehlt: ${rel}`);
  }
}
const wranglerConfig = path.join(projectRoot, "wrangler.toml");
let databaseIdPlaceholder = false;
if (fs.existsSync(wranglerConfig)) {
  const wranglerText = fs.readFileSync(wranglerConfig, "utf8");
  if (!/pages_build_output_dir\s*=\s*"site"/.test(wranglerText)) {
    errors.push("wrangler.toml: pages_build_output_dir = \"site\" fehlt.");
  }
  if (!/binding\s*=\s*"DB"/.test(wranglerText)) {
    errors.push("wrangler.toml: D1-Binding \"DB\" fehlt.");
  }
  databaseIdPlaceholder = /database_id\s*=\s*"0{8}-0{4}-0{4}-0{4}-0{12}"/.test(
    wranglerText
  );
}

const indexHtml = fs.readFileSync(path.join(siteDir, "index.html"), "utf8");
const placeholders = ["[Vor- und Nachname]", "[Anschrift]", "[E-Mail-Adresse]"];
for (const placeholder of placeholders) {
  if (indexHtml.includes(placeholder)) {
    errors.push(`Impressums-Platzhalter nicht ersetzt: ${placeholder}`);
  }
}
if (/unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i.test(indexHtml)) {
  errors.push("index.html verweist noch auf ein externes Skript-CDN.");
}
if (!/\/vendor\/leaflet\/leaflet\.js/.test(indexHtml)) {
  errors.push("Lokales Leaflet-Bundle ist nicht eingebunden.");
}

if (errors.length > 0) {
  console.error("Veröffentlichungs-Check fehlgeschlagen:");
  for (const error of errors) console.error(` - ${error}`);
  console.error(
    "\nTipp: Betreiberangaben beim Build setzen, z. B.\n" +
      '  $env:SITE_OPERATOR_NAME="Vor- und Nachname"\n' +
      '  $env:SITE_OPERATOR_ADDRESS="Straße 1, 12345 Ort"\n' +
      '  $env:SITE_OPERATOR_EMAIL="kontakt@example.org"\n' +
      "  npm run build:site"
  );
  process.exit(1);
}

if (databaseIdPlaceholder) {
  console.warn(
    "Hinweis: In wrangler.toml steht noch die Platzhalter-Datenbank-ID.\n" +
      "  Vor dem Livegang `npx wrangler d1 create band-und-bummel-db` ausführen,\n" +
      "  die echte database_id eintragen und `npm run db:migrate:remote` anwenden."
  );
}

console.log("Veröffentlichungs-Check bestanden: site/ und Cloudflare-Backend sind vollständig.");
