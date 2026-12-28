// scripts/build-site.mjs
//
// Erzeugt den vollständig statischen Veröffentlichungsordner site/:
//   site/            <- public/ (inkl. index.html, CSS, JS, Vendor, _headers)
//   site/dist/src/   <- kompilierter TypeScript-Kern
//   site/data/       <- Stadt-, Kandidaten- und Gameplay-Daten
//
// Optional können die Betreiberangaben im Impressum über Umgebungsvariablen
// gesetzt werden:
//   SITE_OPERATOR_NAME, SITE_OPERATOR_ADDRESS, SITE_OPERATOR_EMAIL

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const siteDir = path.join(projectRoot, "site");

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function copyDir(source, target) {
  if (!fs.existsSync(source)) {
    throw new Error(`Quellordner fehlt: ${source}`);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.cpSync(source, target, { recursive: true });
}

fs.rmSync(siteDir, { recursive: true, force: true });
fs.mkdirSync(siteDir, { recursive: true });

copyDir(path.join(projectRoot, "public"), siteDir);
copyDir(path.join(projectRoot, "dist", "src"), path.join(siteDir, "dist", "src"));
copyDir(path.join(projectRoot, "data"), path.join(siteDir, "data"));

// Betreiberangaben optional beim Build einsetzen.
const indexFile = path.join(siteDir, "index.html");
let indexHtml = fs.readFileSync(indexFile, "utf8");
const replacements = [
  ["[Vor- und Nachname]", process.env.SITE_OPERATOR_NAME],
  ["[Anschrift]", process.env.SITE_OPERATOR_ADDRESS],
  ["[E-Mail-Adresse]", process.env.SITE_OPERATOR_EMAIL],
];
let replacedAny = false;
for (const [placeholder, value] of replacements) {
  if (value && value.trim()) {
    const safeValue = escapeHtml(value.trim());
    const replacement =
      placeholder === "[E-Mail-Adresse]"
        ? `<a href="mailto:${safeValue}">${safeValue}</a>`
        : safeValue;
    indexHtml = indexHtml.replaceAll(placeholder, replacement);
    replacedAny = true;
  }
}
if (replacedAny) {
  fs.writeFileSync(indexFile, indexHtml, "utf8");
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
  "data/cities/index.json",
  "data/gameplay/glossary.json",
  "data/gameplay/etiquette_events.json",
  "data/gameplay/sources.json",
];
for (const rel of requiredFiles) {
  if (!fs.existsSync(path.join(siteDir, rel))) {
    throw new Error(`Pflichtdatei fehlt im Veröffentlichungs-Build: site/${rel}`);
  }
}

console.log(`Veröffentlichungs-Build erstellt: ${siteDir}`);
console.log("Enthalten: public/, dist/src/, data/");
console.log(
  "Online-Konten: functions/ und migrations/ bleiben im Projektordner für Cloudflare Pages."
);
