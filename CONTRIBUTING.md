# Mitwirken & Feedback geben

Danke für dein Interesse an **Band & Bummel – Tradition, Route & Comment**! Dieses Projekt lebt von ehrlichem Feedback, gut belegten Datenhinweisen und Ideen aus der Community.

## Feedback-Hub: Wo gehört was hin?

Bitte wähle im Reiter **„Issues“ → „New issue“** die passende Vorlage:

| Anliegen | Vorlage | Label |
|---|---|---|
| Etwas funktioniert nicht wie erwartet | **Fehlerbericht** | `bug` |
| Lob, Kritik, Spielgefühl, Bedienung | **Feedback & Erfahrung** | `feedback` |
| Neue Idee, Feature-Wunsch, weitere Stadt | **Idee oder Verbesserungsvorschlag** | `enhancement` |
| Falsche/fehlende Angaben zu Häusern, Städten, Quellen oder Glossar | **Datenhinweis / Korrektur** | `data` |

- **Sicherheitslücken** bitte **nicht** öffentlich als Issue melden, sondern vertraulich über [SECURITY.md](SECURITY.md).
- **Allgemeine Infos, Updates und APK-Downloads** findest du im [README](README.md), in den [Releases](../../releases) und im [CHANGELOG](CHANGELOG.md).
- **Live spielen:** https://band-und-bummel.pages.dev

### Bitte beachten

- **Keine persönlichen Daten:** Bitte keine Passwörter, E-Mail-Adressen, Wohnadressen oder Screenshots mit Kontodaten veröffentlichen. Der Bierspitz muss nicht genannt werden.
- **Keine erfundenen Hausdaten:** Namen, Adressen, Farben, Wappen oder Zugehörigkeiten zu realen Verbindungen werden nur mit belastbarer öffentlicher Quelle aufgenommen. Vorschau-Einträge bleiben `verified: false`.
- **Respektvoll bleiben:** Kritik ist willkommen, persönliche Angriffe oder Diskussionen über Personen hinter Verbindungen nicht.
- **Screenshots:** Bitte vor dem Hochladen auf persönliche Angaben prüfen.

## Daten- und Trennungsprinzipien

Das Projekt hält drei Ebenen strikt getrennt:

1. **Rohdaten** (`data/houses_verified*.json`, `VerifiedHouse[]`) – nur bestätigte Angaben, fehlende Felder sind `null`.
2. **Stadt-Konfiguration** (`data/cities/*.json`, `CityConfig`) – Geometrie und neutrale Stadtinformationen, keine Hausdaten.
3. **Spiel-Overlay** (`data/gameplay/*.json`, `HouseGameplayOverlay[]`) – rein spielerische Zustände, städteübergreifend und ohne Haus-Rohdaten.

Bitte halte Pull Requests an diese Trennung. Für neue Städte oder verifizierte Datensätze ist eine nachvollziehbare öffentliche Quelle im PR zu nennen.

## Lokale Entwicklung

Voraussetzungen: **Node.js 22** und npm. Für die Android-App zusätzlich JDK und Android SDK (siehe README-Abschnitt „Android-APK“).

```powershell
npm install
npm test                 # baut TypeScript und führt alle Tests aus
npm start                # Entwicklungsserver auf http://localhost:4173
npm run build:site       # erzeugt den Veröffentlichungsordner site/
npm run check:publish    # prüft site/ und das Cloudflare-Backend
```

Unter Windows-PowerShell mit aktiver ExecutionPolicy ggf. `npm.cmd` statt `npm` verwenden.

**Online-Konto-Backend lokal testen:**

```powershell
npm run build:site
npm run db:migrate:local
npm run preview:pages    # Cloudflare Pages Functions + lokale D1 auf http://localhost:8788
```

**Android-APK bauen:**

```powershell
node android/build.mjs   # Ausgabe: release/band-und-bummel-android-<version>.apk
```

## Pull Requests

- Kleine, thematisch fokussierte PRs sind willkommen.
- Vor dem Einreichen bitte `npm test`, `npm run build:site` und `npm run check:publish` lokal laufen lassen; die GitHub-Actions-Pipeline prüft dasselbe.
- **Nicht einchecken:** `node_modules/`, `dist/`, `site/`, `release/`, `android/build/`, `.wrangler/`, `.dev.vars`, `android/keystore/` oder sonstige Schlüssel/Geheimnisse. Die `.gitignore` deckt diese bereits ab.
- Bei UI-Änderungen bitte Desktop- und Smartphone-Ansicht (≤ 920 px) prüfen.
- Keine erfundenen Testdaten in den Veröffentlichungs-Build einbringen; `check:publish` achtet darauf.

## Releases & Updates

Änderungen werden im [CHANGELOG](CHANGELOG.md) dokumentiert. Größere Stände und die Android-APK werden über GitHub **Releases** veröffentlicht. Die Live-Website wird getrennt davon über Cloudflare Pages deployt.
