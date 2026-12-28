# Band & Bummel – Tradition, Route & Comment (Göttingen-MVP, Multi-City-Architektur)

## Projekt-Hub

| Was? | Wo? |
|---|---|
| **Live spielen** | https://band-und-bummel.pages.dev |
| **GitHub-Repository** | https://github.com/schwalberaser/band-und-bummel |
| **Projektseite (GitHub Pages)** | https://schwalberaser.github.io/band-und-bummel/ |
| **Feedback-Hub & Community** | [Diskussionen](../../discussions) |
| **Haus oder Bund vorschlagen** | [Vorschlagsformular auf der Website](https://band-und-bummel.pages.dev/) · [GitHub-Vorlage](../../issues/new?template=vorschlag_haus_bund.yml) |
| **Projekt unterstützen** | [GoFundMe: Band & Bummel – Kartenbasiertes Strategiespiel](https://gofund.me/627f57ccf) |
| **Fehler, Ideen & Datenhinweise** | [Issues → Neue Meldung](../../issues/new/choose) |
| **Updates, Android-APK & iOS** | [Releases](../../releases) · [CHANGELOG](CHANGELOG.md) · [iOS/Apple-Anleitung](ios/README.md) |
| **Mitwirken / Entwickeln** | [CONTRIBUTING.md](CONTRIBUTING.md) |
| **Sicherheitslücke melden** | [SECURITY.md](SECURITY.md) |

**Kurzbeschreibung:** Band & Bummel ist ein kostenloses, nicht-kommerzielles Lern- und Demonstrationsprojekt: eine kartenbasierte Spielrunde durch Studentenstädte mit Etikette-Entscheidungen, Glossar, Bummelbuch und Highscores – als Website, installierbare PWA (u. a. iPhone/iPad), Android-App und native iOS-App-Quelle. Online-Konten sind optional; ohne Anmeldung bleibt alles lokal im Browser. Namen, Adressen, Farben und Wappen realer Verbindungen werden nicht erfunden, sondern nur mit belastbarer öffentlicher Quelle übernommen.

## Strikte Datentrennung

| Ebene | Datei/Typ | Inhalt |
|---|---|---|
| Rohdaten | `data/houses_verified.example.json` → `VerifiedHouse[]` | Ausschließlich das, was aus deinem lokalen muffix/couleurbummel-Datensatz kommt. `verified: true` NUR wenn bestätigt. Fehlende Felder = `null`. |
| Stadt-Konfiguration | `data/cities/index.json` + `data/cities/<id>.json` → `CityConfig` | Geometrie/Metadaten der Stadt selbst (Bounds, Center, neutraler Kultur-/Stadtraum-Hinweis, Kartenasset). Enthält **keine** Hausdaten. |
| Spiel-Overlay | `data/gameplay_state.example.json` → `HouseGameplayOverlay[]` | Rein spielerische Zustände (Ruf, Besuche, Events). Referenziert Häuser nur über `houseId`, verändert nie die Rohdaten. |

Diese drei Ebenen werden nirgends im Code gemischt. Für eine neue Stadt legst du ein `CityConfig`-Objekt unter `data/cities/<id>.json` an, trägst es in `data/cities/index.json` ein und ergänzt bei Bedarf eigenes `houses_verified.<stadt>.json` – die Engine (`src/geo.ts`, `src/gameLoop.ts`) ist stadtunabhängig.

## Wichtiger Hinweis zu den Beispieldaten

Die mitgelieferten `*.example.json`-Dateien enthalten **ausschließlich generische `TEST_HOUSE_*`-Platzhalter** mit `name: null`, `association: null` usw. Es wurden hier **keine Studentenverbindungen, Hausnamen, Adressen, Farben oder Wappen** erfunden oder aus dem Gedächtnis ergänzt.

## Dateien

```
src/
  types.ts           CityConfig, VerifiedHouse, HouseGameplayOverlay
  validateImport.ts  Filter-/Validierungsskript (siehe unten)
  geo.ts             Haversine-Distanz + Routenberechnung
  gameLoop.ts         MVP-Loop: Routenwahl, Ankunft, Event, Ruf, Bummelbuch
data/
  city_config.example.json
  houses_verified.example.json
  houses_candidates_goettingen.json
  houses_candidates_tuebingen.json
  houses_candidates_heidelberg.json
  houses_candidates_marburg.json
  houses_candidates_bonn.json
  houses_candidates_jena.json
  houses_candidates_erlangen.json
  houses_candidates_freiburg.json
  houses_candidates_wuerzburg.json
  gameplay_state.example.json
  cities/
    index.json               Zentrale Stadt-Registry (9 Städte, Pfade relativ zu data/)
    goettingen.json          CityConfig Göttingen
    tuebingen.json           CityConfig Tübingen
    heidelberg.json          CityConfig Heidelberg
    marburg.json             CityConfig Marburg
    bonn.json                CityConfig Bonn
    jena.json                CityConfig Jena
    erlangen.json            CityConfig Erlangen
    freiburg.json            CityConfig Freiburg im Breisgau
    wuerzburg.json           CityConfig Würzburg
  gameplay/
    glossary.json            Allgemeine Begriffe aus dem Verbindungsleben (mit optionalen sourceIds)
    etiquette_events.json    Allgemeine Etikette-Entscheidungen für Haus-Stopps
    sources.json             Kulturelle Hintergrundquellen (Gutenberg-Bier-Comment + lokale Begleit-PDFs)
public/
  index.html         UI-Shell inkl. Startmenü, Lexikon-Tab, Rechtliches-Dialog & Footer
  styles.css         Abend-Theme, Responsive Layout, Fokus-/Dialog-/Footer-Styles
  app.js             Karten-, Routen-, Session-, Glossar- & Dialog-Logik (importiert dist/src/*)
  icons.js           Abhängigkeitsfreier Inline-SVG-Iconsatz + bewegte 2D-Szenen
  logo.png           Logo „Band & Bummel“ (transparent, für Startseite und Kopfzeile)
  favicon-32.png     Favicon (32 × 32)
  apple-touch-icon.png  Apple-Touch-Icon (180 × 180)
  icon-192.png / icon-512.png / icon-maskable-512.png  App-Icons für das Manifest
  tvc-zirkel.png     Goldfarben angepasster Zirkel der T.V.C. zu Bremen (transparent)
  manifest.webmanifest  Web-App-Manifest (Name, Theme-Farbe, Icons)
  robots.txt         Crawler-Freigabe
  _headers           Sicherheits-Header (CSP etc.) für Netlify/Cloudflare Pages
  vendor/leaflet/    Leaflet 1.9.4 lokal (kein CDN, inkl. LICENSE und Marker-Bildern)
scripts/
  serve.mjs          Abhängigkeitsfreier HTTP-Server (localhost:4173; --site für site/)
  build-site.mjs     Erzeugt den statischen Veröffentlichungsordner site/
  check-publish.mjs  Veröffentlichungs-Check (Pflichtdateien, Platzhalter, kein CDN)
tests/
  validateImport.test.ts
  geo.test.ts
  gameLoop.test.ts
  candidatesData.test.ts
  cityRegistry.test.ts
  gameplayData.test.ts
  icons.test.ts
  publication.test.ts
```

## Multi-City-Stadtpakete (`data/cities/`)

- **Registry**: `data/cities/index.json` listet Göttingen (Standard) sowie Tübingen, Heidelberg, Marburg, Bonn, Jena, Erlangen, Freiburg im Breisgau und Würzburg. Jeder Eintrag verweist auf `config` sowie optional `verifiedHouses` und `candidates` (Pfade relativ zu `data/`); `null` bedeutet: keine Datei vorhanden.
- **CityConfig**: Jede `data/cities/<id>.json` enthält `{ id, name, context, bounds, center, startHouseId, mapAssetRef }`. `context` ist ein kurzer, neutraler Kultur-/Stadtraum-Hinweis; Namen, Adressen, Farben und Wappen von Häusern werden nicht erfunden.
- **Kandidaten für alle Städte**: Für die acht weiteren Städte liegen keine `VerifiedHouse[]`-Rohdaten vor (`verifiedHouses: null`), aber jeweils recherchierte Vorschau-Kandidaten unter `data/houses_candidates_<id>.json` (`verified: false`, `guestPolicy: null`, `name: null`), referenziert in der Registry. Anzahl: Tübingen 25, Heidelberg 13, Marburg 23, Bonn 21, Jena 5, Erlangen 13, Freiburg 31, Würzburg 12. Quellen sind die jeweiligen Wikipedia-Listen „Liste der Studentenverbindungen in …“ sowie OpenStreetMap (`amenity=fraternity`/Adressdaten, ODbL) und für Jena einzelne offizielle Seiten; jede Quelle ist pro Eintrag in `sourceRef` dokumentiert. Es werden keine Hausdaten erfunden: Die Einträge sind bewusst `verified: false`, `web_research_cross_verified` oder `web_research_single_source` und werden vom Strict-Grounding-Filter nicht als verifiziert durchgelassen. Städte ohne jegliche Hausdateien würden weiterhin den Hinweis „Noch keine verifizierten Hausdaten hinterlegt – importiere sie über `VerifiedHouse[]`“ zeigen; sobald ein `VerifiedHouse[]`-Export vorliegt, Datei unter `data/` ablegen und in der Registry als `verifiedHouses` referenzieren.
- **Geteilte Spielregeln**: `data/gameplay/glossary.json` und `data/gameplay/etiquette_events.json` bleiben städteübergreifend und werden nicht pro Stadt dupliziert.

## Allgemeine Etikette- & Glossardaten (`data/gameplay/`)

Diese Ebene ist strikt von den Haus-Rohdaten getrennt und enthält ausschließlich allgemein anerkannte Begriffe und Etikette-Regeln – keine erfundenen Namen, Adressen, Farben oder Wappen realer Verbindungen.

- **`data/gameplay/glossary.json`**: 25 Begriffe mit `{ id, term, category, shortDefinition, etiquetteTip, sourceIds? }` (u. a. adH, Bursche, Fux, Alter Herr, Chargierte, Comment, Kneipe, Kommers, Couleurbummel, Bummelbuch, Bierjunge, Schmollis, Farben tragen, Convent, Stafette, Pressen, Bierehre, Bierherrlichkeit, Bierspitz, Farbenbruder, Göttinger Runde). 21 Begriffe verweisen über `sourceIds` auf passende Einträge in `sources.json`; die Suche im Lexikon durchsucht auch diese Quellenangaben.
- **`data/gameplay/sources.json`**: 20 kulturelle Hintergrundquellen ohne Hausdaten – der historische *Allgemeine deutsche Bier-Comment* von A. Gerlach (Project Gutenberg eBook #55699, https://www.gutenberg.org/files/55699/55699-h/55699-h.htm), der Webshop Couleurfetisch.de als Beispielübersicht für Couleurgegenstände (Zipfel, Bänder, Kopfcouleur, Stickereien, Zubehör) sowie 18 Begleit-PDFs der T.V. Concordia zu Bremen (Grundlagenwissen, Kleidungsordnung/Couleur, Bandarten/Fuxenbesteck, Grußworte, Bierstreit, Kneipvokabular, Kneiprechte, Präsidium, Grundsätze korporierter Studentenschaft 1–4, Nichtschlagen/Schlagen, optionale Fechtfibel, Bremer Verbindungen, Mützenspiel, Comment 2017, Lateinischer Bullshit). Die Quellen dienen ausschließlich als kultureller und quellenkritischer Hintergrund; sie sind weder verifizierte Hausdaten noch Beschreibungen realer Häuser im Spiel. Der Gutenberg-Text wird als historische, vergleichende Sammlung eingeordnet; lokale Comments (etwa der Comment 2017) weichen im Detail ab.
- **`data/gameplay/etiquette_events.json`**: 10 allgemeine Etikette-Entscheidungen für Haus-Stopps mit jeweils 3 taktischen Antwortoptionen. Jede Option beeinflusst `reputationDelta`, `timeCostMinutes` und `moodDelta` (optional `pegelDelta`) und verweist über `relatedTermIds` auf Glossarbegriffe. Die Entscheidungen zu **Stafette/Pressen** und zur **Göttinger Runde der drei Farbenbrüder** enthalten bewusst risikoarme Alternativen (fair anfeuern, Wasser trinken, ablehnen), da niemand zum Mittrinken gedrängt werden soll.
- **Hinweis zur Begriffswahl**: „Stafette“, „Pressen“, „Bierehre“ und „Farbenbruder“ sind etablierte Begriffe aus dem Verbindungsleben. „Bierherrlichkeit“ ist ein allgemeiner, oft scherzhaft-poetischer Ausdruck für Bierstimmung und kein einheitlicher Comment-Begriff. Die **Göttinger Runde** wird hier gemäß Projektangabe als lokale Trinkrunde beschrieben, bei der drei Farbenbrüder gegeneinander antreten; eine öffentliche Quelle dazu wurde nicht gefunden.
- **UI**: Beim Laden erscheint zuerst das **Startmenü** von *Band & Bummel - Tradition, Route & Comment* mit animierter 2D-Szene, **Spieler-Erstellung mit Bierspitz** (eigener Rufname, Vorschlags-Button, gespeichert in `localStorage`) und optionaler **Bundeszugehörigkeit** (z. B. KSCV, CV, WSC; erscheint bei Angabe in der Kopfzeile und in der Highscore-Liste), Stadt-, Datenmodus- und Beginn-Uhrzeit-Auswahl (Standard 19:30) sowie "Karte öffnen". Der Bierspitz wird in der Kopfzeile und im Abend-Tab angezeigt und erscheint nach einer abgeschlossenen Route mit mindestens einem Haus in der **Highscore-Liste** (Tab „Highscore“, lokal in `localStorage`, Top 10; Score 0–100 aus Ruf 50 %, Stimmung 35 % und Maßhalten 15 %, wobei Maßhalten = 100 − Pegel ist; kein Zeitanteil mehr). Die Route kann beliebig viele Stationen umfassen (mindestens 1 Haus, keine Duplikate); „Zufall“ wählt 3–5 Häuser bzw. alle verfügbaren. Erst nach „Karte öffnen“ wird die Karte freigegeben; über „Startmenü“ in der Kopfzeile lässt es sich erneut öffnen. In der Kopfzeile schaltet ein **Stadt-Dropdown** zwischen allen 9 registrierten Städten um; die Leaflet-Karte springt auf `center`/`bounds`, der Stadt-Kontext wird angezeigt, und Städte ohne Hausdaten erhalten den oben genannten Hinweis. Im Tab **Abend** wird bei Erreichen jedes Hauses eine passende Entscheidung samt Auswirkungen angezeigt; die zugehörigen Glossarbegriffe erscheinen direkt als Info-Feld und Tooltip. Jede Entscheidung und jede Antwortoption trägt zusätzlich ein eigenes, generisches Inline-SVG-Icon aus `public/icons.js` (Theme-Farbe `currentColor`, keine externen Abhängigkeiten, keine Wappen oder Farben realer Verbindungen). Die Icons sind dezent animiert; jede Entscheidungskarte zeigt außerdem eine größere bewegte 2D-Szene (z. B. drei anstoßende Gläser bei der Göttinger Runde, Staffel-Gläser mit wanderndem Stab, blätterndes Bummelbuch). Alle Bewegungen laufen rein über CSS-Keyframes und werden bei `prefers-reduced-motion: reduce` abgeschaltet. Der Tab **Lexikon** bietet eine durchsuchbare Übersicht aller Begriffe inklusive Quellenangaben pro Begriff und einer aufklappbaren Quellenliste (`#source-list`) am Anfang des Tabs. Die **Göttinger Runde der drei Farbenbrüder** erscheint als Abschluss-Entscheidung am letzten Haus.

## Filter-/Validierungsskript

`filterVerifiedCityHouses(rawEntries, cityId)` extrahiert aus einer gemischten Gesamt-JSON ausschließlich Einträge, die:

1. zur gewünschten `cityId` gehören (andere Städte werden stillschweigend übersprungen),
2. eine `id` besitzen,
3. `verified === true` sind,
4. `sourceType` entweder nicht gesetzt oder `"local_verified_dataset"` ist (Web-Recherche-Kandidaten werden auch bei `verified: true` abgelehnt),
5. gültige `lat`/`lng`-Koordinaten haben (Bereich ±90/±180, `Number.isFinite`).

Rückgabe: `{ valid, rejected, duplicates }`. `rejected` nennt je Eintrag den Ablehnungsgrund (`not_verified` | `disallowed_source_type` | `invalid_coordinates` | `missing_id`). `duplicates` listet `id`s, die mehrfach als valide Kandidaten auftauchen (meldet, dedupliziert aber automatisch – es gewinnt der erste Treffer).

## MVP-Loop & Routing

1. `selectEveningRoute(availableHouses, [id1, ...], cityId)` – wählt beliebig viele verifizierte Häuser (mindestens 1, keine Duplikate), wirft bei leerer Auswahl/Duplikaten/fremder Stadt/fehlenden oder ungültigen Koordinaten/`verified=false`.
2. `resolveFootRoute(housesInOrder, { walkSpeedMps, provider, osrmBaseUrl, timeoutMs })` – ermittelt echte Fußwege über OSRM (`foot`-Profil, GeoJSON-Geometrie) und fällt bei fehlendem Routing/Timeout pro Teilstrecke sauber auf `calculateRoute` (Haversine-Luftlinie, Standard `1,3 m/s`) inkl. `fallbackNotice` zurück.
3. `startEveningSession(cityId, route, overlays, { startMinuteOfDay, routeSummary, initialMood, initialPegel })` – startet die Abend-Session mit frei wählbarer Beginn-Uhrzeit als Minute des Tages (0–1439, Standard `19:30` = 1170), Tagesphase (`abenddaemmerung` / `abend` / `nacht`), `mood` (Start `60`) und `pegel` (Start `0`). `EveningScheduleState` enthält nur `startMinuteOfDay`, `currentMinuteOfDay`, `elapsedMinutes` und `phase`; es gibt kein Zeitbudget und keine Overtime mehr.
4. `arriveAtHouse(session, houseId, availableEvents)` – prüft Routenzugehörigkeit & Doppelbesuch, addiert Gehzeit + Aufenthaltsdauer (Standard `35 min`), löst ein passendes `EtiquetteEvent` aus, aktualisiert `reputation`, `mood`, `pegel` (jeweils geklemmt `0–100`), die Uhrzeit/Tagesphase und hängt einen `BummelbuchEntry` inkl. `feedback` (`VisitFeedback`) an. `calculateEveningScore(session)` bewertet mit Ruf 50 %, Stimmung 35 % und Maßhalten 15 %.

### Ansatzpunkt für den `muffix/couleurbummel`-Import
Aktuell liegt im Repo sowie in `Desktop/`, `Documents/` und `Downloads/` **kein** lokaler Klon oder Export von `muffix/couleurbummel` vor. Die Datenpipeline bleibt daher strikt auf `data/houses_verified.example.json` (und künftige verifizierte Dateien) beschränkt. Ein echter Export wird an genau einer Stelle eingespeist:
1. Roh-Export nach `data/houses_verified.<stadt>.json` ablegen (nur bestätigte Einträge mit `verified: true` und `sourceType: "local_verified_dataset"`, fehlende Felder = `null`).
2. Über `filterVerifiedCityHouses(rawEntries, "<cityId>")` in `src/validateImport.ts` validieren/deduplizieren.
3. `valid` an `selectEveningRoute` übergeben – Web-Kandidaten aus `data/houses_candidates_goettingen.json` bleiben im Produktivpfad blockiert.

## Build, Tests & Browser-Prototyp

```bash
npm install
npm run test          # kompiliert nach dist/ und führt node:test aus (34 Tests)
npm start             # kompiliert nach dist/ und startet die Entwicklung auf http://localhost:4173
npm run build:site    # baut den vollständigen statischen Veröffentlichungsordner site/
npm run preview:site  # liefert site/ unter http://localhost:4173 aus (inkl. Sicherheits-Header, ohne Online-Konten)
npm run db:migrate:local # wendet die D1-Migration lokal an (einmalig)
npm run preview:pages # startet Cloudflare Pages Functions + D1 lokal über Wrangler
npm run check:publish # prüft site/ und das Cloudflare-Backend vor der Veröffentlichung
```

*(Hinweis unter Windows-PowerShell bei aktiver ExecutionPolicy: `npm.cmd run test` bzw. `npm.cmd start` verwenden.)*

## Veröffentlichung (Cloudflare Pages + D1)

Die Website wird als statischer Ordner `site/` ausgeliefert; die optionalen **Online-Spielerkonten** laufen über Cloudflare Pages Functions (`functions/api/…`) und eine D1-Datenbank (`migrations/`). Ohne Anmeldung bleibt das Spiel wie bisher rein lokal nutzbar. `npm run build:site` erzeugt `site/`:

```
site/
  index.html, styles.css, app.js, icons.js, logo.png, favicon-32.png, apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png, manifest.webmanifest, robots.txt, _headers
  vendor/leaflet/…
  dist/src/…   (kompilierter TypeScript-Kern)
  data/…       (Städte, Kandidaten, Gameplay-Daten)
```

### Online-Spielerkonten

- **Konto anlegen/anmelden**: Direkt auf der Startseite im Kasten **„Anmelden / Spielerkonto (optional)“** – noch bevor Karte und Spiel geöffnet werden – mit Bierspitz und Passwort (mind. 8 Zeichen); für die Kontoerstellung wird die optionale Bundeszugehörigkeit aus „Spieler erstellen“ übernommen. Der Bierspitz ist der eindeutige Kontoname (Groß-/Kleinschreibung egal); eine E-Mail wird nicht benötigt. Alternativ stehen derselbe Login und die Kontoverwaltung im Seitenreiter **„Login“** (bzw. „Konto“, sobald angemeldet) bereit; die Konto-Pille in der Kopfzeile öffnet diesen Reiter.
- **Sicherheit**: Passwörter werden als PBKDF2-SHA256-Hash mit individuellem Salt gespeichert, Sitzungstoken nur als SHA-256-Hash in D1. Das Session-Cookie ist `HttpOnly`, `SameSite=Lax` und (unter HTTPS) `Secure`; es gilt 30 Tage. Schreibende API-Aufrufe prüfen zusätzlich die Herkunft (Same-Origin). **Rate-Limiting** in D1 (`rate_limits`): max. 40 Anmeldeversuche pro IP und 15 Min., max. 10 Versuche pro Konto und 15 Min., max. 8 Registrierungen pro IP und Stunde, max. 5 Passwortbestätigungen beim Löschen pro Konto und 15 Min.; Überschreitungen liefern HTTP 429 mit `Retry-After` und deutscher Meldung. **HSTS** (`Strict-Transport-Security: max-age=31536000; includeSubDomains`) wird für statische Dateien und API-Antworten gesetzt.
- **Highscores**: Im Konto werden die Top 10 online in D1 gespeichert. Der Score wird serverseitig aus Ruf 50 %, Stimmung 35 % und Maßhalten 15 % berechnet. Das Bummelbuch bleibt lokal im Browser.
- **Konto löschen**: Im Reiter „Konto“ mit Passwortbestätigung; dabei werden Konto, Sitzungen und Online-Highscores entfernt. „Abmelden“ beendet nur die Sitzung. Die Bundeszugehörigkeit kann im Konto-Reiter und im Startmenü geändert werden.
- **Ohne Backend**: Läuft die Seite ohne Functions (z. B. `npm run preview:site`), bleibt der Gastmodus voll funktionsfähig; der Kontobereich zeigt dann einen Hinweis statt der Anmeldefelder.

### Cloudflare-Einrichtung

Bereits eingerichtet (27.12.2026):
- Pages-Projekt `band-und-bummel` (Produktions-Branch `main`), live unter https://band-und-bummel.pages.dev
- D1-Datenbank `band-und-bummel-db` (ID `92fdaea7-6f13-45de-85ca-8636ea31b4cc`, Region EEUR), Migrationen `0001_accounts.sql` und `0002_rate_limits.sql` angewendet

**Neu veröffentlichen** (nach Änderungen an `public/`, `src/` oder `data/`):

```powershell
npm.cmd run deploy:pages   # baut site/ und lädt es nach Cloudflare Pages hoch
```

Die einmalige Einrichtung für ein neues Konto wäre:
1. `npx wrangler login`
2. `npx wrangler d1 create band-und-bummel-db`, `database_id` in `wrangler.toml` eintragen
3. `npm.cmd run db:migrate:remote` (legt `users`, `sessions`, `highscores` an)
4. `npx wrangler pages project create band-und-bummel --production-branch main`
5. `npm.cmd run deploy:pages`

**Eigene Domain:** Im Cloudflare-Dashboard unter Workers & Pages → `band-und-bummel` → Custom domains die Domain `bandundbummel.de` verbinden (HTTPS wird automatisch bereitgestellt). Voraussetzung ist, dass die Domain in Cloudflare als Zone liegt bzw. die Nameserver auf Cloudflare zeigen. Als `www`- oder Apex-Domain ggf. beide Varianten verbinden und eine Weiterleitung einrichten.

**Lokal mit Konten testen:** `npm.cmd run build:site`, `npm.cmd run db:migrate:local`, `npm.cmd run preview:pages` (startet Cloudflare Pages Functions + lokale D1 über Wrangler, Standard `http://localhost:8788`). Der einfache `npm run preview:site` liefert nur die Statik ohne API.

- **Sicherheits-Header**: `public/_headers` (und damit `site/_headers`) setzt CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` und `Permissions-Policy`. Die CSP erlaubt nur eigene Skripte/Styles, die eigene API (`'self'`), OSM-Kartenkacheln und OSRM-Routenabfragen. `scripts/serve.mjs` sendet dieselben Header für die lokale Vorschau.
- **Kein CDN**: Leaflet 1.9.4 liegt lokal unter `public/vendor/leaflet/` (inkl. `LICENSE`), Icons und Szenen sind Inline-SVGs. Externe Verbindungen entstehen nur beim Laden der Karte (OpenStreetMap-Kacheln) und optional bei der Fußweg-Routenberechnung (OSRM); darauf weist der Dialog „Rechtliches & Datenschutz“ hin.
- **Impressum / Betreiberangaben**: Im Abschnitt „Impressum / Betreiberangaben“ in `public/index.html` steht der vom Betreiber vorgegebene Grußtext des Fuxenstalls der T.V.C. aus dem Concordenhaus in Bremen. Formale Kontaktdaten (Name, Anschrift, E-Mail) sind dort derzeit nicht eingetragen; falls für den Livebetrieb erforderlich, können sie direkt ergänzt oder über die optionalen Build-Variablen `SITE_OPERATOR_NAME`, `SITE_OPERATOR_ADDRESS` und `SITE_OPERATOR_EMAIL` eingesetzt werden, sofern wieder Platzhalter verwendet werden. `check:publish` schlägt fehl, solange Platzhalter im Build stehen oder Pflichtdateien fehlen. Bei GitHub Pages entfällt `_headers`; die Header müssen dort anderweitig gesetzt werden (oder der Hoster unterstützt `_headers`).
- **Datenschutz**: Kein Tracking, keine Werbung. Ohne Anmeldung werden Bierspitz, optionaler Bund, Highscores und Bummelbuch nur in `localStorage` gespeichert. Mit Online-Konto werden Bierspitz, Bund, Passwort-Hash, Highscores und eine Sitzung/ein Session-Cookie auf Cloudflare Pages/D1 gespeichert; die Datenschutzhinweise im Dialog beschreiben dies. Kartenkacheln und OSRM werden erst beim Öffnen der Karte bzw. bei der Routenberechnung kontaktiert.
- **Barrierefreiheit & Bedienung**: Skip-Link zum Inhalt, sichtbarer Tastaturfokus, ARIA-Rollen für Tabs/Dialoge, Tastatursteuerung der Tab-Leiste (Pfeiltasten, Pos1, Ende), Fokusführung für Startmenü und Rechtliches-Dialog, `prefers-reduced-motion` schaltet alle Animationen ab, responsives Layout für schmale Fenster. Auf Smartphones (≤ 920 px) wird die Karte nach der ersten Hausauswahl bzw. nach „Zufällige Route“ automatisch eingeklappt und der Routenbereich in den Blick gescrollt; über „Karte einblenden/ausblenden“ lässt sie sich jederzeit wieder öffnen. Beim Start eines Abends oder Tab-Wechsel bleibt die Karte ebenfalls eingeklappt, damit das Panel den ganzen Bildschirm nutzt.

### Browser-Prototyp (`public/`, `scripts/serve.mjs`)
- **Direkte Wiederverwendung des Kerns**: `public/app.js` lädt die kompilierten ES-Module direkt aus `dist/src/` (`geo.js`, `validateImport.js`, `gameLoop.js`).
- **Stadt-Umschalter**: Lädt die Registry und alle `CityConfig`-Dateien; pro Stadt werden nur die in der Registry referenzierten Hausdateien geladen. Ein Wechsel setzt eine laufende Route/Session zurück, aktualisiert Karte (`center`/`bounds`), Stadt-Kontext und Leerzustand.
- **Zwei Datenmodi (im Header umschaltbar)**:
  - **Kandidaten (Vorschau)**: Pro Stadt zeigt die Karte die Einträge aus `data/houses_candidates_<id>.json` (Göttingen 33, Tübingen 25, Heidelberg 13, Marburg 23, Bonn 21, Jena 5, Erlangen 13, Freiburg 31, Würzburg 12) auf einer interaktiven Karte (Leaflet/OpenStreetMap mit Offline-SVG-Fallback). Die Rohdateien bleiben unverändert (`verified: false`, `guestPolicy: null`); nur im Arbeitsspeicher wird eine temporäre Session-Projektion erstellt.
  - **3 Test-Häuser**: Führt `data/houses_verified.example.json` live durch `filterVerifiedCityHouses` (nur Göttingen).
  - Beim Stadtwechsel fällt die UI automatisch auf den Modus zurück, für den die Stadt Daten besitzt (Kandidaten bzw. verifizierte Test-Häuser).
- **Funktionen**: Routenwahl mit beliebig vielen Häusern (mindestens 1; Klick auf Karte/Liste, Suche, Reihenfolge, Zufall mit 3–5 Häusern), frei wählbare Beginn-Uhrzeit (Default 19:30), Haversine-Distanz & Gehzeit mit Tempo-Slider, animierter Fußweg zwischen den Stationen, allgemeine datengetriebene Etikette-Entscheidungen aus `data/gameplay/etiquette_events.json` inkl. Glossar-Info/Tooltips, animierter SVG-Icons und bewegter 2D-Szenen für Handlungen/Optionen (ohne erfundene Fakten über reale Verbindungen), durchsuchbarer **Lexikon**-Tab mit Quellenangaben, **Highscore-Liste** (abgeschlossene Abende mit Bierspitz und optionaler Bundeszugehörigkeit, Top 10 lokal in `localStorage` oder – bei angemeldetem Online-Konto – in Cloudflare D1, Eintrag mit `stops` und `startTime`), Ruf-Clamping `0–100`, lokales `Bummelbuch` (`localStorage`).

Alle Unit-Tests laufen mit Node 22 (eingebauter `node:test`-Runner, keine externen Test-Frameworks nötig) und verwenden ausschließlich `TEST_HOUSE_*`-IDs sowie frei erfundene (aber realistische) Koordinaten/Distanzen – keine realen Vereinsdaten. Die zusätzlichen Datensatz-Checks in `tests/candidatesData.test.ts` prüfen nur Schema, Bounds und Strict-Grounding.

## Android-APK

Unter `android/` liegt ein schlanker, eigenständiger Android-Wrapper (WebView, ohne Gradle/Capacitor) für die Live-Seite https://band-und-bummel.pages.dev. Die fertige, selbstsignierte APK liegt nach dem Build unter `release/band-und-bummel-android-1.0.1.apk`.

**Voraussetzungen zum Bauen:** JDK (z. B. das JBR von Android Studio, automatisch unter `D:\Android Studio\jbr` oder über `JAVA_HOME` erkannt) und Android SDK mit Plattform `android.jar` sowie `build-tools` (automatisch unter `%LOCALAPPDATA%\Android\Sdk` oder über `ANDROID_HOME` erkannt).

```powershell
node android/build.mjs
```

- **App-Verhalten:** Öffnet die Live-Website mit aktiviertem JavaScript, DOM-Storage und Cookies (Online-Konto funktioniert), dunklem Splash-/Ladehintergrund, Zurück-Taste = WebView-Verlauf, externe Links öffnen im Systembrowser. Bei fehlender Verbindung erscheint eine eigene Offline-Seite (`android/assets/offline.html`) mit „Erneut versuchen“; die App benötigt Internet für Karte, Konto und Highscores.
- **Technische Daten:** Paket `de.bandundbummel.app`, Version `1.0.1` (Code 2), `minSdk 24` (Android 7.0+), `targetSdk 34`, Berechtigungen nur `INTERNET` und `ACCESS_NETWORK_STATE`, nur HTTPS (`usesCleartextTraffic="false"`), adaptive und Legacy-Launcher-Icons aus dem „Band & Bummel“-Logo, App-Name „Band & Bummel“.
- **Signatur:** Selbstsignierter Release-Schlüssel unter `android/keystore/band-und-bummel-release.jks` (Alias/Passwort `bandundbummel`; nur für Sideloading, nicht für Google Play). Bei Veröffentlichung einer Aktualisierung denselben Schlüssel verwenden, damit Android die neue APK als Update akzeptiert.
- **Installation auf dem Smartphone:** APK aufs Gerät übertragen (z. B. per USB, Cloud oder Messenger) und in den Android-Einstellungen „Installation unbekannter Apps“ für die verwendete App (Dateimanager/Browser) erlauben; alternativ per `adb install -r release\band-und-bummel-android-1.0.1.apk`. Die App benötigt keine Play-Dienste.

## Apple-Geräte (iPhone/iPad): PWA & native iOS-App

Für Apple-Geräte stehen zwei Wege bereit (Details in [`ios/README.md`](ios/README.md)):

- **Installierbare PWA (sofort nutzbar, ohne Mac/App Store):** Die Website https://band-und-bummel.pages.dev ist mit Web-App-Manifest, Apple-Touch-Icon, iOS-Meta-Tags, Service Worker (`public/sw.js`) und Offline-Fallback ausgestattet. In Safari → **Teilen** → **„Zum Home-Bildschirm“** → **„Hinzufügen“**; Band & Bummel läuft danach mit eigenem Icon im Vollbild. Der Dialog **„Als App installieren“** auf der Website erklärt die Schritte für iPhone/iPad, Android und Desktop.
- **Native iOS-App (Xcode-Quellcode unter `ios/`):** schlanker Swift-/`WKWebView`-Wrapper (iOS 15.0+, iPhone & iPad, Bundle `de.bandundbummel.app`), externe Links im Systembrowser, Offline-Seite, App-Icon aus dem Projektlogo und XcodeGen-Projektdefinition (`ios/project.yml`). Bau auf einem Mac mit Xcode: `cd ios && xcodegen generate && open BandUndBummel.xcodeproj`. Für App Store/TestFlight sind ein Apple-Developer-Konto und Signing erforderlich; der GitHub-Actions-Workflow `.github/workflows/ios.yml` prüft den Simulator-Build automatisch.

## Web-Recherche (Ergebnis vom 20.12.2026, erweitert)

Auf Nachfrage habe ich öffentlich im Web recherchiert, da das eigentliche muffix/couleurbummel-Dataset **nicht** öffentlich ist (siehe `CONTRIBUTING.md` des Projekts: die echten Daten liegen in einer privaten Firebase-DB, im Repo liegt nur ein kleiner Test-Dump). Ergebnis liegt in `data/houses_candidates_goettingen.json` – **separat** von `houses_verified.example.json`, mit `verified: false` und Feld `sourceType`:

- **`web_research_cross_verified` (33 Einträge, decken 35 der 36 Einträge auf der Uni-Liste ab)**: Name + Adresse stimmen zwischen mindestens zwei unabhängigen Quellen überein (offizielle Liste der Uni Göttingen, Uni-Gebäudekatalog, offizielle Vereins-Websites/Impressen, Dachverbände wie CV/ATB/SV, Google Places, OpenStreetMap/Nominatim, Denkmalverzeichnis Niedersachsen, Vereinsregister/Verzeichnisse). Höchste Vertrauensstufe der Web-Recherche, aber **noch kein Ersatz** für deine eigene lokale Verifikation.
- **Korrektur gegenüber dem ersten Stand**:
  - Die 6 bisher nur einfach belegten Einträge (`web_research_single_source`) wurden über die jeweiligen offiziellen Vereins-Websites/Impressen (bzw. OSM und Denkmalverzeichnis) doppelt bestätigt und auf `web_research_cross_verified` hochgestuft. Bei den beiden Doppelhäusern (`Hermann-Föge-Weg 8` und `Theaterstraße 15`) sind jeweils Einschränkungen zu den Mitbewohnerinnen (`A.V. Parnassia`: Impressum nennt Hildesheimer Postadresse; `ADV Talithia`: laut Wikipedia/lysi.de suspendiert/inaktiv) in `sourceRef` vermerkt.
  - **Corps Agronomia Hallensis** wurde wieder aufgenommen: Der frühere Ausschluss bezog sich auf ein Altgebäude (UMG Lehrhospital). Laut offizieller Liste der Uni Göttingen und eigener Website (`corps-agronomia.de`) liegt das aktive Verbindungshaus seit 1957 am **Friedländer Weg 47, 37085 Göttingen** (Richard-Zsigmondy-Haus).
  - 14 zuvor fehlende aktive Verbindungen wurden samt Koordinaten (OpenStreetMap/Nominatim) ergänzt.
- **Abgleich gegen die offizielle Uni-Liste** (https://www.uni-goettingen.de/de/530599.html – **36 Einträge**):
  - **35 von 36** Einträgen sind jetzt über die 33 Hauseinträge in `data/houses_candidates_goettingen.json` abgedeckt (2 Häuser laut Uni-Gebäudekatalog doppelt belegt).
  - **Bewusst ausgeschlossen**: `Corps Bremensia` (steht nicht auf der aktuellen Uni-Liste aktiver Verbindungen – laut Wikipedia 1971 aus dem KSCV ausgetreten).
  - **Ohne bestätigte Göttinger Hausadresse (1 Eintrag)**: `Studentische Jägerschaft Hubertia` (laut Vereinsregister VR 200063 nur Sitz `Im Dunsbach 6, 36251 Ludwigsau-Mecklar`, kein bestätigtes Verbindungshaus in Göttingen gefunden).
- **Wichtig zu `K.St.V. Winfridia` vs. `Königsberger Burschenschaft Gothia`**: In OpenStreetMap existiert ein fehlverorteter Node `KStV Winfridia Göttingen, 23, Ewaldstraße` direkt neben dem Winfridenhaus (`Otto-Wallach-Weg 12`). In den Kandidatendaten sind beide Adressen korrekt getrennt (`Winfridia`: Otto-Wallach-Weg 12; `KB Gothia`: Ewaldstraße 23).

**Wichtig:** `guestPolicy` (Gäste erlaubt/offen/geschlossen) wurde für keinen Eintrag aus dem Web bestätigt und bleibt überall `null`. Diese Information müsste entweder aus deinem lokalen Datensatz kommen oder individuell bei den Verbindungen erfragt werden – sie öffentlich zu erraten wäre mit dem Strict-Grounding-Prinzip nicht vereinbar.

Bevor `data/houses_candidates_goettingen.json` in den echten Spielbetrieb geht, solltest du pro Eintrag `verified` bewusst auf `true` setzen (und ggf. mit deinem lokalen muffix-Export abgleichen/mergen) – das Filterskript lässt per Design nichts mit `verified: false` durch.

## Nächste Schritte für dich

1. `data/houses_verified.example.json` durch deinen echten, bereits auf `city == "Göttingen"` gefilterten muffix-Export ersetzen (gerne als vollständige Liste, dann validiere ich sie mit demselben Skript gegen Duplikate/ungültige Koordinaten).
2. `city_config.example.json` → echtes `startHouseId` und `mapAssetRef` ergänzen, sobald feststeht, welches verifizierte Haus als Startpunkt dient.
3. Reale `EtiquetteEvent`-Inhalte (Text, Ruf-Deltas) nachliefern – aktuell nur als generischer Typ im Code vorgesehen, ohne erfundene Beispieltexte zu realen Häusern.

## GitHub Pages

Zusätzlich zur Live-Website gibt es eine schlanke Projektseite unter https://schwalberaser.github.io/band-und-bummel/ (Datei `index.html`). Sie wird bei Änderungen an `main` automatisch über GitHub Actions (`.github/workflows/pages.yml`) veröffentlicht.
