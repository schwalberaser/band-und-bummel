// tests/publication.test.ts
//
// Prüft die technischen Voraussetzungen für eine Veröffentlichung:
// - Meta-Angaben, Favicon, Manifest und robots.txt sind vorhanden
// - Leaflet wird lokal aus public/vendor/ geladen (kein CDN)
// - Sicherheits-Header (CSP etc.) sind für statische Hosts hinterlegt
// - der Veröffentlichungs-Build ist als npm-Skript eingerichtet

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const readPublic = (rel: string) =>
  fs.readFileSync(new URL(`../../public/${rel}`, import.meta.url), "utf8");

test("index.html: Meta-Angaben, Favicon, Manifest und robots.txt", () => {
  const html = readPublic("index.html");
  assert.match(html, /<html lang="de">/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /name="description"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /property="og:description"/);
  assert.match(html, /rel="icon"[^>]*favicon-32\.png/);
  assert.match(html, /rel="apple-touch-icon"[^>]*apple-touch-icon\.png/);
  assert.match(html, /rel="manifest"[^>]*manifest\.webmanifest/);
  assert.match(html, /class="start-menu-logo"[^>]*src="\/logo\.png"/);
  assert.match(html, /class="brand-mark"[^>]*src="\/logo\.png"/);

  const manifest = JSON.parse(readPublic("manifest.webmanifest"));
  assert.equal(manifest.lang, "de");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.match(icon.src, /^\/icon-.*\.png$/);
    assert.ok(
      fs.existsSync(new URL(`../../public${icon.src}`, import.meta.url)),
      `Icon fehlt: ${icon.src}`
    );
  }
  for (const file of [
    "logo.png",
    "favicon-32.png",
    "apple-touch-icon.png",
    "icon-192.png",
    "icon-512.png",
    "icon-maskable-512.png",
    "tvc-zirkel.png",
  ]) {
    assert.ok(fs.existsSync(new URL(`../../public/${file}`, import.meta.url)), `${file} fehlt`);
  }
  assert.match(html, /src="\/tvc-zirkel\.png"/);
  assert.match(html, /alt="Zirkel der T\.V\.C\. zu Bremen"/);
  assert.match(html, /Verantwortlich für dieses Angebot:[\s\S]*?Grafik &amp; Gestaltung: TW-Studios &amp; TW-Designs/);
  assert.match(html, /src="\/tw-designs-logo\.png"/);
  assert.match(html, /alt="Logo von TW-Designs"/);
  assert.ok(fs.existsSync(new URL("../../public/tw-designs-logo.png", import.meta.url)));
  assert.match(html, /legal-operator-credit[\s\S]*?legal-operator-intro[\s\S]*?kostenloses, nicht-kommerzielles Lern- und Demonstrationsprojekt[\s\S]*?legal-operator-greeting/);
  assert.ok(fs.existsSync(new URL("../../public/robots.txt", import.meta.url)));
});

test("Startmenü: optionale Bundeszugehörigkeit ist vorhanden", () => {
  const html = readPublic("index.html");
  assert.match(html, /id="start-player-bund"/);
  assert.match(html, /Bundeszugehörigkeit \(optional\)/);
  assert.match(html, /id="top-bund-pill"/);
  const app = readPublic("app.js");
  assert.match(app, /BUND_MAX_LENGTH/);
  assert.match(app, /bund: getBund\(\)/);
});

test("Leaflet wird lokal eingebunden, nicht über ein externes CDN", () => {
  const html = readPublic("index.html");
  assert.match(html, /\/vendor\/leaflet\/leaflet\.css/);
  assert.match(html, /\/vendor\/leaflet\/leaflet\.js/);
  assert.doesNotMatch(html, /unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/i);
  assert.ok(fs.existsSync(new URL("../../public/vendor/leaflet/leaflet.js", import.meta.url)));
  assert.ok(fs.existsSync(new URL("../../public/vendor/leaflet/leaflet.css", import.meta.url)));
  assert.ok(fs.existsSync(new URL("../../public/vendor/leaflet/LICENSE", import.meta.url)));
});

test("Sicherheits-Header und Veröffentlichungs-Skripte sind konfiguriert", () => {
  const headers = readPublic("_headers");
  assert.match(headers, /Content-Security-Policy:/);
  assert.match(headers, /X-Content-Type-Options: nosniff/);
  assert.match(headers, /X-Frame-Options: DENY/);
  assert.match(headers, /Referrer-Policy:/);

  const pkg = JSON.parse(
    fs.readFileSync(new URL("../../package.json", import.meta.url), "utf8")
  );
  assert.ok(pkg.scripts["build:site"], "build:site-Skript fehlt");
  assert.ok(pkg.scripts["preview:site"], "preview:site-Skript fehlt");
  assert.ok(pkg.scripts["check:publish"], "check:publish-Skript fehlt");
});

test("GitHub-Projektseite ist auf Website und in der Android-App verlinkt", () => {
  const html = readPublic("index.html");
  assert.match(html, /https:\/\/schwalberaser\.github\.io\/band-und-bummel\//);
  assert.match(html, /https:\/\/github\.com\/schwalberaser\/band-und-bummel/);
  const offline = fs.readFileSync(
    new URL("../../android/assets/offline.html", import.meta.url),
    "utf8"
  );
  assert.match(offline, /https:\/\/schwalberaser\.github\.io\/band-und-bummel\//);
  assert.match(offline, /https:\/\/github\.com\/schwalberaser\/band-und-bummel/);
});

test("Vorschlagsfunktion für nicht vertretene Häuser und Bünde ist eingebunden", () => {
  const html = readPublic("index.html");
  assert.match(html, /data-open-suggest/);
  assert.match(html, /id="suggest-dialog"/);
  assert.match(html, /id="suggest-form"/);
  const app = readPublic("app.js");
  assert.match(app, /initSuggestDialog/);
  assert.match(app, /issues\/new/);
  assert.match(app, /labels=data&title=/);
  assert.ok(
    fs.existsSync(
      new URL("../../.github/ISSUE_TEMPLATE/vorschlag_haus_bund.yml", import.meta.url)
    )
  );
});

test("Feedback-Hub: Issue-Auswahl durchgehend deutsch, ohne englische GitHub-Zusatzlinks", () => {
  const config = fs.readFileSync(
    new URL("../../.github/ISSUE_TEMPLATE/config.yml", import.meta.url),
    "utf8"
  );
  assert.match(config, /^blank_issues_enabled: false\s*$/m);
  assert.match(config, /Sicherheitslücke vertraulich melden/);
  // SECURITY.md würde GitHubs englischen Link "View security reporting instructions" einblenden.
  assert.ok(fs.existsSync(new URL("../../SICHERHEIT.md", import.meta.url)));
  assert.ok(
    !fs.existsSync(new URL("../../SECURITY.md", import.meta.url)),
    "SECURITY.md bitte nicht anlegen – sonst erscheint der englische GitHub-Hinweis."
  );
  const dir = new URL("../../.github/ISSUE_TEMPLATE/", import.meta.url);
  const templates = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".yml") && file !== "config.yml");
  assert.ok(templates.length >= 5, "Alle deutschen Issue-Vorlagen müssen vorhanden sein");
  for (const file of templates) {
    const content = fs.readFileSync(new URL(file, dir), "utf8");
    assert.match(content, /^name: [A-ZÄÖÜ]/m, `${file} braucht einen deutschen Namen`);
    assert.doesNotMatch(content, /SECURITY\.md/, `${file} darf nicht auf SECURITY.md verweisen`);
  }
});

test("Apple-Geräte: PWA-Manifest, Service Worker und iOS-Projekt sind vorhanden", () => {
  const html = readPublic("index.html");
  assert.match(html, /name="apple-mobile-web-app-capable" content="yes"/);
  assert.match(html, /name="apple-mobile-web-app-title" content="Band &amp; Bummel"/);
  assert.match(html, /rel="apple-touch-icon"[^>]*apple-touch-icon\.png/);
  assert.match(html, /data-open-install/);
  assert.match(html, /id="install-dialog"/);
  const app = readPublic("app.js");
  assert.match(app, /serviceWorker\.register\("\/sw\.js"\)/);
  assert.match(app, /beforeinstallprompt/);
  const sw = readPublic("sw.js");
  assert.match(sw, /CORE_ASSETS/);
  assert.match(sw, /\/api\//);
  // Network-first: Aktualisierungen (HTML/CSS/JS) müssen online sofort ankommen.
  assert.match(sw, /fetch\(request\)\s*\.then/);
  assert.doesNotMatch(sw, /cached \|\| network/);
  assert.match(html, /\/styles\.css\?v=\d+/);
  assert.match(html, /\/app\.js\?v=\d+/);
  // Logo im Header führt zurück zur Startseite.
  assert.match(html, /<a[^>]*id="brand-home"[^>]*href="\/"/s);
  assert.match(app, /getElementById\("brand-home"\)[\s\S]*?openStartMenu\(\)/);
  const manifest = JSON.parse(readPublic("manifest.webmanifest"));
  assert.equal(manifest.display, "standalone");
  for (const rel of [
    "ios/project.yml",
    "ios/README.md",
    "ios/BandUndBummel/AppDelegate.swift",
    "ios/BandUndBummel/WebViewController.swift",
    "ios/BandUndBummel/Info.plist",
    "ios/BandUndBummel/offline.html",
    "ios/BandUndBummel/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png",
    ".github/workflows/ios.yml",
  ]) {
    assert.ok(
      fs.existsSync(new URL(`../../${rel}`, import.meta.url)),
      `Datei fehlt: ${rel}`
    );
  }
});

test("GoFundMe-Kampagne ist auf Website, Projektseite und in den Apps verlinkt", () => {
  const gofundme = /https:\/\/gofund\.me\/627f57ccf/;
  for (const file of [
    "public/index.html",
    "index.html",
    "android/assets/offline.html",
    "ios/BandUndBummel/offline.html",
    "README.md",
    ".github/ISSUE_TEMPLATE/config.yml",
  ]) {
    const content = fs.readFileSync(new URL(`../../${file}`, import.meta.url), "utf8");
    assert.match(content, gofundme, `GoFundMe-Link fehlt in ${file}`);
  }
  const html = readPublic("index.html");
  const css = readPublic("styles.css");
  assert.match(html, /class="support-fab"[\s\S]*?href="https:\/\/gofund\.me\/627f57ccf"/);
  assert.match(css, /\.support-fab\s*\{[^}]*position:\s*fixed;[^}]*right:/s);
  assert.match(css, /\.support-fab\s*\{[^}]*bottom:/s);
});
