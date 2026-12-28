// scripts/build-site.mjs
//
// Erzeugt den vollständig statischen Veröffentlichungsordner site/:
//   site/            <- public/ (inkl. index.html, CSS, JS, Vendor, _headers)
//   site/dist/src/   <- kompilierter TypeScript-Kern
//   site/data/       <- Stadt-, Kandidaten- und Gameplay-Daten

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const siteDir = path.join(projectRoot, "site");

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
