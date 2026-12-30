# Hinweise für KI-Agenten

Dieses Repository enthält die Live-Website **Band & Bummel – Tradition, Route & Comment**, die GitHub-Projektseite, die Android-App und die native iOS-Quelle. Dieses Dokument beschreibt, wie Änderungen sicher geprüft und veröffentlicht werden.

## Arbeitsweise

1. Änderungen können direkt auf `main` oder über einen eigenen Branch mit Pull Request erfolgen. KI-Agenten dürfen nach bestandenen Prüfungen **eigenständig mergen und veröffentlichen**; eine menschliche Freigabe ist nicht erforderlich.
2. Vor jedem Commit lokal prüfen:
   - `npm.cmd run test` (unter PowerShell ggf. `npm.cmd` statt `npm`; Linux/macOS: `npm`)
   - `node --check public/app.js`
   - `npm.cmd run build:site`
   - `node scripts/check-publish.mjs`
3. Fehlschlagende Prüfungen nicht umgehen und keine Qualitäts-/Sicherheitsprüfungen abschwächen. Riskante Eingriffe (Löschen von Daten oder Konten, Ändern von Zugangsdaten, Zahlungen, Veröffentlichungen außerhalb der vorgesehenen Workflows) nur nach ausdrücklicher Bestätigung des Betreibers.
4. Keine Zugangsdaten, Tokens, Passwörter, Keystores oder Kontodetails (z. B. Cloudflare-Account-/Datenbank-IDs) im Repository speichern. Zugangsdaten gehören ausschließlich in GitHub Actions Secrets oder in die lokale Umgebung des Betreibers.
5. Interne Arbeitsnotizen, Rechercheprotokolle und lokale Pfade gehören nicht in öffentliche Dateien wie `README.md`. Mitwirkenden- und Entwicklerhinweise stehen in `CONTRIBUTING.md`.

## Automatische Veröffentlichung

Nach einem Push auf `main` laufen folgende GitHub-Actions-Workflows:

| Workflow | Aufgabe |
|---|---|
| `Prüfung` (`.github/workflows/ci.yml`) | Tests, Veröffentlichungs-Build und Publish-Check |
| `Deploy GitHub Pages` (`.github/workflows/pages.yml`) | aktualisiert die Projektseite `index.html` |
| `Deploy Cloudflare Pages` (`.github/workflows/deploy-cloudflare.yml`) | testet erneut und veröffentlicht die Website nach Cloudflare Pages |
| `iOS-Build (Simulator)` (`.github/workflows/ios.yml`) | baut die iOS-App nur bei Änderungen unter `ios/**` |

Der Cloudflare-Deploy benötigt die GitHub-Secrets `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID`. Fehlen sie, wird der Workflow-Lauf mit einem Hinweis übersprungen und die Website nicht verändert.

Lokaler Deploy (falls konfiguriert):

```powershell
$env:CI="1"; $env:WRANGLER_HIDE_BANNER="true"; npm.cmd run deploy:pages
```

Bei lokalem Deploy über PowerShell kann Wrangler trotz Erfolgsmeldung einen Exit-Code 1 liefern; die Ausgabe und die Live-Website prüfen.

## Projektregeln

- **Titel:** „Band & Bummel – Tradition, Route & Comment“. „Couleurbummel“ bleibt ein Glossarbegriff; das Glossar hat 25 Begriffe; der Bierspitz steht in der Highscore-Liste.
- **Spielwertung:** In `src/gameLoop.ts` zählen Ruf 50 %, Stimmung 35 % und Maßhalten (100 − Pegel) 15 %; kein Zeitanteil. Highscores: Top 10.
- **Keine erfundenen Hausdaten:** Namen, Adressen, Farben, Wappen oder Zugehörigkeiten realer Verbindungen nur mit belastbarer öffentlicher Quelle aufnehmen. Vorschau-Einträge bleiben `verified: false`.
- **Strikte Datentrennung:** `CityConfig`, `VerifiedHouse[]` und `HouseGameplayOverlay[]` (`data/gameplay/`) bleiben getrennt.
- **Online-Konto minimal:** Bierspitz, Passwort (nur Hash), optional Bund, Highscores. Das Bummelbuch bleibt lokal, der Gastmodus funktioniert ohne Konto. Keine E-Mail, keine Verifizierung, kein Passwort-Reset.
- **Website statisch:** Keine externen Skript-CDNs; Leaflet liegt lokal unter `public/vendor/leaflet/`.
- **Impressum:** Grußtext, Concordia-Spruch inklusive absichtlichem Zusatz „1:50“, Original-TVC-Zirkel und Vermerk „Grafik & Gestaltung: TW-Studios & TW-Designs“ samt TW-Designs-Logo (`public/tw-designs-logo.png`). Keine formalen Kontaktdaten erfinden.
- **Unterstützen:** Nur der schwebende goldene Herz-Button unten rechts (`#support-fab`) verlinkt auf GoFundMe. Keine Textlinks zum Spenden; Spenden sind freiwillig und ohne Gegenleistung.
- **Link-Icons:** Verlinkungen außer „Unterstützen“ erhalten ein kleines Emoji-Icon mit `aria-hidden="true"`.
- **Header-Logo:** Ein Klick auf das Logo oben links öffnet das Startmenü, ohne die Seite neu zu laden.
- **Apple/Android:** PWA in `public/` (Manifest, Service Worker `public/sw.js`, Installationsdialog), native iOS-Quelle unter `ios/`, Android-WebView-Wrapper unter `android/`.
- **Sprache:** Die sichtbare Website und die Dokumentation sind auf Deutsch.

## Projektstruktur

- `public/` – Website (HTML, CSS, JS, Icons, Manifest, Service Worker)
- `src/` – TypeScript-Spielkern und Datenvalidierung
- `data/` – Städte, Kandidaten- und verifizierte Hausdaten, Gameplay-Overlay
- `functions/` + `migrations/` – Cloudflare-Pages-Functions und D1-Migrationen
- `android/`, `ios/` – App-Quellen
- `scripts/` – Build-, Publish-, Prüf- und Deploy-Skripte
- `tests/` – `node:test`-Tests
- `index.html` – Landing-Page der GitHub-Projektseite

## App-Builds

- **Android-APK:** `node android/build.mjs` (benötigt JDK und Android SDK). Signierter Keystore und `release/`/`android/build/` sind ignoriert und dürfen nicht committet werden.
- **iOS:** `ios/project.yml` wird über XcodeGen in ein Xcode-Projekt überführt. Ein signiertes `.ipa` ist nur auf macOS mit Apple-Developer-Konto möglich; der Simulator-Build läuft über GitHub Actions.
