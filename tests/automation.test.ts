// tests/automation.test.ts
//
// Prüft die Automatisierung und die statischen Qualitätsregeln:
// - KI-Agenten dürfen nach bestandenen Prüfungen eigenständig veröffentlichen
// - Cloudflare- und Android-Workflows nutzen nur GitHub-Secrets
// - PWA-Asset-Versionen in index.html und sw.js bleiben synchron
// - grundlegende Barrierefreiheits-Regeln im statischen HTML

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const readRepo = (rel: string) =>
  fs.readFileSync(new URL(`../../${rel}`, import.meta.url), "utf8");

test("AGENTS.md und Cloudflare-Workflow regeln die eigenständige Veröffentlichung", () => {
  const agents = readRepo("AGENTS.md");
  assert.match(agents, /KI-Agenten dürfen nach bestandenen Prüfungen \*\*eigenständig mergen und veröffentlichen\*\*/);
  assert.match(agents, /npm\.cmd run test/);
  assert.match(agents, /build:site/);
  assert.match(agents, /check-publish/);
  assert.match(agents, /Keine Zugangsdaten, Tokens, Passwörter/);

  const workflow = readRepo(".github/workflows/deploy-cloudflare.yml");
  assert.match(workflow, /push:\s*\n\s*branches:\s*\[main\]/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /secrets\.CLOUDFLARE_API_TOKEN/);
  assert.match(workflow, /secrets\.CLOUDFLARE_ACCOUNT_ID/);
  assert.match(workflow, /npm test/);
  assert.match(workflow, /npm run build:site/);
  assert.match(workflow, /npm run check:publish/);
  assert.match(workflow, /wrangler pages deploy site --project-name band-und-bummel --branch main/);
  // Ohne Secrets darf der Workflow nicht fehlschlagen, aber auch nicht deployen.
  assert.match(workflow, /steps\.config\.outputs\.configured == 'true'/);
});

test("Android-Workflow baut die APK mit denselben Secrets wie der lokale Build", () => {
  const workflow = readRepo(".github/workflows/android.yml");
  assert.match(workflow, /tags:\s*\n\s*-\s*"v\*"/);
  assert.match(workflow, /workflow_dispatch:/);
  assert.match(workflow, /secrets\.ANDROID_KEYSTORE_BASE64/);
  assert.match(workflow, /secrets\.ANDROID_KEY_PASSWORD/);
  assert.match(workflow, /node android\/build\.mjs/);
  assert.match(workflow, /ANDROID_VARIANT=tv node android\/build\.mjs/);
  assert.match(workflow, /actions\/upload-artifact@v4/);
  assert.match(workflow, /gh release create/);
  assert.match(workflow, /contents:\s*write/);

  const buildScript = readRepo("android/build.mjs");
  assert.match(buildScript, /process\.env\.ANDROID_KEY_PASSWORD/);
  assert.match(buildScript, /process\.env\.ANDROID_VERSION_NAME/);
  assert.match(buildScript, /process\.env\.ANDROID_VERSION_CODE/);
  assert.match(buildScript, /process\.env\.ANDROID_VARIANT/);
  assert.match(buildScript, /AndroidManifest-tv\.xml/);
  assert.match(buildScript, /band-und-bummel-android\$\{IS_TV \? "-tv" : ""\}/);
  assert.match(buildScript, /android\/keystore\/release-password\.txt/);
  // Das Keystore-Passwort darf nicht fest im öffentlichen Quelltext stehen.
  assert.doesNotMatch(buildScript, /KEY_PASS\s*=\s*["']/);
  // Windows- und POSIX-Werkzeugnamen werden unterstützt.
  assert.match(buildScript, /isWindows \? "aapt2\.exe" : "aapt2"/);
  assert.match(buildScript, /buildTool\("apksigner\.bat", "apksigner"\)/);

  const gitignore = readRepo(".gitignore");
  assert.match(gitignore, /android\/keystore\//);
  assert.match(gitignore, /android\/build\//);
  assert.match(gitignore, /release\//);
});

test("Android-TV-Variante: Manifest, Banner, D-Pad-Navigation und Build-Variante", () => {
  const manifest = readRepo("android/AndroidManifest-tv.xml");
  assert.match(manifest, /android\.software\.leanback/);
  assert.match(manifest, /android\.hardware\.touchscreen[\s\S]*?android:required="false"/);
  assert.match(manifest, /android:banner="@drawable\/tv_banner"/);
  assert.match(manifest, /android\.intent\.category\.LEANBACK_LAUNCHER/);
  assert.match(manifest, /android:screenOrientation="landscape"/);
  assert.match(manifest, /android:theme="@style\/AppThemeTv"/);
  const styles = readRepo("android/res/values/styles.xml");
  assert.match(styles, /name="AppThemeTv"/);
  const activity = readRepo("android/src/de/bandundbummel/app/MainActivity.java");
  assert.match(activity, /UI_MODE_TYPE_TELEVISION/);
  assert.match(activity, /FEATURE_LEANBACK/);
  assert.match(activity, /injectTvNavigation/);
  assert.match(activity, /tv-nav\.js/);
  assert.match(activity, /evaluateJavascript/);
  const nav = readRepo("android/assets/tv-nav.js");
  assert.match(nav, /ArrowDown/);
  assert.match(nav, /DPAD|code === 23|code === 20/);
  assert.match(nav, /bb-tv-focus/);
  assert.match(nav, /btn-enter-map/);
  // TV-Kartensteuerung: große Zoom-/Pan-/Fit-Buttons und Tastenkürzel.
  assert.match(nav, /bb-tv-map-controls/);
  assert.match(nav, /bb-tv-map-out/);
  assert.match(nav, /Karte verkleinern/);
  assert.match(nav, /runMapAction\("zoomOut"\)/);
  assert.match(nav, /action: "panUp"/);
  assert.match(nav, /action: "fit"/);
  assert.match(nav, /PageDown/);
  assert.match(nav, /leaflet-control-zoom/);
  const app = readRepo("public/app.js");
  assert.match(app, /window\.__bbMapActions\s*=/);
  assert.match(app, /zoomOut:\s*\(\)\s*=>\s*state\.map\?\.zoomOut\(\)/);
  assert.match(app, /panBy\(\[-panStep, 0\]/);
  assert.match(app, /fit:\s*\(\)\s*=>\s*fitMapToHouses\(\)/);
  assert.match(app, /exposeMapActions\(\);/);
  for (const density of ["mdpi", "hdpi", "xhdpi", "xxhdpi"]) {
    const banner = new URL(
      `../../android/res/drawable-${density}/tv_banner.png`,
      import.meta.url
    );
    assert.ok(fs.existsSync(banner), `TV-Banner fehlt: ${banner}`);
    assert.ok(fs.statSync(banner).size > 1000, `TV-Banner zu klein: ${banner}`);
  }
  const generator = readRepo("scripts/generate-tv-banner.mjs");
  assert.match(generator, /tv_banner\.png/);
  assert.match(readRepo("package.json"), /tv-banner:generate/);
});

test("Update-Benachrichtigung: Android-Release-Prüfung und PWA-Hinweis", () => {
  const activity = readRepo("android/src/de/bandundbummel/app/MainActivity.java");
  assert.match(activity, /releases\/latest/);
  assert.match(activity, /checkForUpdates\(\);/);
  assert.match(activity, /Update verfügbar/);
  assert.match(activity, /Herunterladen/);
  assert.match(activity, /Alle Versionen/);
  assert.match(activity, /dismissed_version/);
  assert.match(activity, /band-und-bummel-android-tv-/);
  assert.match(activity, /HttpURLConnection/);
  assert.match(activity, /AlertDialog\.BUTTON_POSITIVE/);
  const app = readRepo("public/app.js");
  assert.match(app, /function showUpdateNotice/);
  assert.match(app, /controllerchange/);
  assert.match(app, /updatefound/);
  assert.match(app, /Neue Version verfügbar/);
  assert.match(app, /btn-reload-update/);
  const css = readRepo("public/styles.css");
  assert.match(css, /\.update-notice\s*\{/);
});

test("Querformat-Ansicht für Smartphones: Karte und Spielecke nebeneinander", () => {
  const css = readRepo("public/styles.css");
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 540px\)/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) minmax\(280px, 38%\)/);
  assert.match(css, /\.workspace \.map-pane \{\s*\n\s*min-height: 0;[\s\S]*?visibility: visible;/);
  assert.match(css, /\.workspace\.mobile-map-collapsed \.map-pane \{\s*\n\s*visibility: hidden;/);
  // Status-Pills (Besuche, Ruf, Konto) werden im Querformat nicht gestaucht/abgeschnitten.
  assert.match(css, /\.topbar-meta \{\s*\n\s*flex: 0 0 auto;[\s\S]*?overflow: visible;/);
  assert.match(css, /@media \(orientation: landscape\) and \(max-height: 540px\) and \(max-width: 860px\)/);
  // Karte ist auch im Querformat ausblendbar.
  assert.match(css, /\.workspace\.mobile-map-collapsed \{\s*\n\s*grid-template-columns: 0 minmax\(0, 1fr\);/);
  assert.match(css, /\.mobile-map-toggle \{\s*\n\s*display: flex;/);
  const app = readRepo("public/app.js");
  assert.match(app, /matchMedia\("\(max-width: 920px\) and \(orientation: portrait\)"\)/);
  assert.ok(
    (app.match(/\(max-width: 920px\) and \(orientation: portrait\)/g) ?? []).length >= 2,
    "isMobileViewport und mobileQuery müssen auf Hochformat begrenzt sein"
  );
  assert.match(app, /function isCompactLandscape\(\)/);
  assert.match(app, /function canCollapseMap\(\)/);
  assert.match(app, /const isCollapsedOnScreen = canCollapseMap\(\) && shouldCollapse;/);
});

test("PWA-Asset-Version in index.html und sw.js bleibt synchron", () => {
  const html = readRepo("public/index.html");
  const sw = readRepo("public/sw.js");
  const match = sw.match(/const ASSET_VERSION = "([^"]+)";/);
  assert.ok(match, "ASSET_VERSION fehlt in sw.js");
  const version = match[1];
  assert.ok(html.includes(`/styles.css?v=${version}`), "styles.css-Version weicht ab");
  assert.ok(html.includes(`/app.js?v=${version}`), "app.js-Version weicht ab");
  assert.match(sw, new RegExp(`/styles\\.css\\?v=\\$\\{ASSET_VERSION\\}`));
  assert.match(sw, /const CACHE_NAME = "band-und-bummel-pwa-v2"/);
});

test("statisches HTML erfüllt grundlegende Barrierefreiheits-Regeln", () => {
  const html = readRepo("public/index.html");

  // Jedes Bild hat ein alt-Attribut (dekorative Bilder mit alt="").
  for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
    assert.match(img, /\balt=/, `Bild ohne alt-Attribut: ${img.slice(0, 100)}`);
  }

  // Links mit target="_blank" sind gegen window.opener abgesichert.
  for (const anchor of html.match(/<a\b[^>]*target="_blank"[^>]*>/g) ?? []) {
    assert.match(anchor, /\brel="[^"]*noopener/, `target="_blank" ohne noopener: ${anchor.slice(0, 140)}`);
  }

  // Buttons haben einen Typ; keine Inline-Event-Handler (CSP script-src 'self').
  for (const button of html.match(/<button\b[^>]*>/g) ?? []) {
    assert.match(button, /\btype="(button|submit|reset)"/, `Button ohne type: ${button.slice(0, 140)}`);
  }
  assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/i, "Inline-Event-Handler im HTML gefunden");

  // Dialoge sind über aria-labelledby benannt und die Ziele existieren.
  for (const dialog of html.match(/<dialog\b[^>]*>/g) ?? []) {
    const labelledBy = dialog.match(/\baria-labelledby="([^"]+)"/);
    assert.ok(labelledBy, `Dialog ohne aria-labelledby: ${dialog.slice(0, 140)}`);
    assert.ok(
      html.includes(`id="${labelledBy[1]}"`),
      `aria-labelledby-Ziel fehlt: ${labelledBy[1]}`
    );
  }

  assert.match(html, /class="skip-link"[^>]*href="#main-content"/);
  assert.match(html, /id="main-content"/);
  assert.doesNotMatch(html, /<a\b[^>]*href="#"/, "Platzhalter-Link href=\"#\" im statischen HTML");
});

test("öffentliche Seite enthält keine internen Betriebs- oder Platzhalterhinweise", () => {
  for (const file of [
    "public/index.html",
    "scripts/build-site.mjs",
    "scripts/check-publish.mjs",
  ]) {
    const content = readRepo(file);
    assert.doesNotMatch(content, /SITE_OPERATOR_/, `${file}: interne Build-Variable gefunden`);
    assert.doesNotMatch(content, /\[Vor- und Nachname\]|\[Anschrift\]|\[E-Mail-Adresse\]/, `${file}: Platzhalter gefunden`);
  }
});

test("GitHub-Pages-Landingpage und README binden das Logo ein", () => {
  const readme = readRepo("README.md");
  assert.match(readme, /<img src="public\/logo\.png" alt="Logo von Band &amp; Bummel"/);
  const html = readRepo("index.html");
  assert.match(html, /<img class="logo" src="logo\.png" alt="Logo von Band &amp; Bummel"/);
  assert.match(html, /rel="icon"[^>]*href="favicon-32\.png"/);
  const workflow = readRepo(".github/workflows/pages.yml");
  assert.match(workflow, /cp public\/logo\.png _site\/logo\.png/);
  assert.match(workflow, /cp public\/favicon-32\.png _site\/favicon-32\.png/);
});

test("Browser-Installation ist auf Landingpage, README und im Spiel verlinkt", () => {
  const landing = readRepo("index.html");
  assert.match(landing, /id="install"/);
  assert.match(landing, /Im Browser als App installieren/);
  assert.match(landing, /href="https:\/\/band-und-bummel\.pages\.dev\/\?install=1"/);
  const readme = readRepo("README.md");
  assert.match(readme, /## Als App im Browser installieren/);
  assert.match(readme, /band-und-bummel\.pages\.dev\/\?install=1/);
  const app = readRepo("public/app.js");
  assert.match(app, /function openInstallFromQuery\(\)/);
  assert.match(app, /params\.get\("install"\) !== "1"/);
  assert.match(app, /initInstallDialog\(\);\s*\n\s*openInstallFromQuery\(\);/);
  // Firefox-Sonderfall: kein beforeinstallprompt, eigene Hinweise in Dialog, Landingpage und README.
  assert.match(app, /\/Firefox\\\/\//);
  assert.match(readRepo("public/index.html"), /<h3>Firefox<\/h3>/);
  assert.match(landing, /<strong>Firefox:<\/strong>/);
  assert.match(readme, /\*\*Firefox:\*\*/);
  // Safari/Apple: macOS "Zum Dock hinzufügen" und iOS "Zum Home-Bildschirm".
  assert.match(readRepo("public/index.html"), /<h3>Mac \(Safari\)<\/h3>/);
  assert.match(readRepo("public/index.html"), /Zum Dock hinzufügen/);
  assert.match(landing, /Mac \(Safari 17 \/ macOS Sonoma oder neuer\)/);
  assert.match(readme, /\*\*Mac \(Safari 17 \/ macOS Sonoma oder neuer\):\*\*/);
  assert.match(app, /\/Macintosh\//);
  assert.match(app, /Zum Dock hinzufügen/);
});

test("Kartenleiste enthält keine Datenbestand-Umschaltung mehr", () => {
  const html = readRepo("public/index.html");
  const controls = html.match(/<div class="topbar-controls">[\s\S]*?<\/header>/);
  assert.ok(controls, "topbar-controls fehlt");
  assert.doesNotMatch(controls[0], /data-mode=|seg-btn|Datenbestand/);
  assert.match(controls[0], /id="city-select"/);
  // Die Auswahl im Startmenü bleibt erhalten.
  assert.match(html, /id="start-mode-select"/);
});

test("Städteliste in der Auswahl wird alphabetisch sortiert", () => {
  const app = readRepo("public/app.js");
  const fn = app.match(/function populateCitySelectors\(\) \{[\s\S]*?\n\}/);
  assert.ok(fn, "populateCitySelectors fehlt");
  assert.match(fn[0], /\[\.\.\.\(state\.cityRegistry\?\.cities \?\? \[\]\)\]\.sort/);
  assert.match(fn[0], /localeCompare\(b\.name, "de"\)/);
});
