# Änderungen / Updates

Alle wichtigen Änderungen an **Band & Bummel – Tradition, Route & Comment**. Neueste Einträge stehen oben. Die Veröffentlichung größerer Stände und der Android-APK erfolgt über GitHub-Releases.

## 1.0.34 - Dezember 2026

- **Impressum:** Kurzer Projektabsatz zwischen Grafikvermerk und Grußtext ergänzt (kostenloses, nicht-kommerzielles Lern- und Demonstrationsprojekt). Asset-Version 20261245.

## 1.0.33 - Dezember 2026

- **Impressum:** Das TW-Designs-Logo steht jetzt beim Vermerk „Grafik & Gestaltung: TW-Studios & TW-Designs“ im Impressum. Asset-Version 20261244.

## 1.0.32 - Dezember 2026

- **Impressum:** Unter „Verantwortlich für dieses Angebot“ ist jetzt der Vermerk „Grafik & Gestaltung: TW-Studios & TW-Designs“ eingetragen. Asset-Version 20261243.

## 1.0.31 - Dezember 2026

- **GitHub-Feedback-Hub auf Deutsch:** Die leere Issue-Vorlage („Blank issue“) ist deaktiviert und damit nur noch für Mitwirkende mit Schreibrechten sichtbar; alle anderen sehen im Issue-Formular ausschließlich die deutschen Vorlagen. Die Sicherheitsanleitung liegt jetzt als `SICHERHEIT.md` bei (statt `SECURITY.md`), damit GitHub nicht mehr den englischen Link „View security reporting instructions“ einblendet; die vertrauliche Meldung ist weiterhin über den deutschen Kontaktlink „Sicherheitslücke vertraulich melden“ erreichbar. Auch die Diskussionskategorien tragen deutsche Namen (Allgemein, Ideen, Fragen & Antworten, Umfragen, Zeigen & Teilen, Ankündigungen).

## 1.0.30 - Dezember 2026

- **Karte im Querformat ausblendbar:** In der optimierten Querformat-Ansicht (mobile Website und App) erscheint jetzt ebenfalls der Button „Karte ausblenden“ / „Karte einblenden“. Beim Ausblenden nutzt die Spielecke mit Tabs die volle Breite; beim Einblenden stehen Karte und Spielecke wieder nebeneinander. Tab-Wechsel lassen die Karte im Querformat bewusst offen. Asset-Version 20261242.

## 1.0.29 - Dezember 2026

- **Querformat-Kopfzeile:** Besuche, Ruf und Kontoart werden in der kompakten Queransicht nicht mehr abgeschnitten. Die Status-Pills behalten immer ihre volle Breite; stattdessen wird bei Platzmangel die Steuerleiste (Stadt/Startmenü/Links) horizontal scrollbar. Auf schmalen Querformat-Displays (bis 860 px Breite) bleibt nur das Logo statt des Schriftzugs. Asset-Version 20261241.

## 1.0.28 - Dezember 2026

- **Optimierte Querformat-Ansicht für Smartphones:** Auf der mobilen Website und in der App liegen Karte und Spielecke im Querformat jetzt nebeneinander (Karte links, Tabs/Spielbereich rechts) statt untereinander. Die Kopfzeile wird einzeilig und kompakt, Untertitel sowie Spieler-Pills werden ausgeblendet, die Fußzeile bleibt eine flache wischbare Zeile, der Unterstützen-Button rückt kompakt über die Fußzeile. Gilt für Website und Android-App ohne APK-Update (Asset-Version 20261240).

## 1.0.27 - Dezember 2026

- **Update-Benachrichtigung in der Android-App:** Mobil- und TV-App prüfen beim Start (höchstens alle 6 Stunden) die neueste GitHub-Release. Ist eine neuere Version verfügbar, öffnet sich ein Dialog mit „Herunterladen“ (lädt automatisch die passende Mobil- oder TV-APK), „Alle Versionen“ und „Später“ (Erinnerung nach 24 Stunden). Auf Android TV liegt der Fokus direkt auf „Herunterladen“. Version 1.0.4 (Code 10004).
- **Update-Hinweis für die PWA:** Meldet der Service Worker eine neue Version, erscheint ein kleiner Hinweis „Neue Version verfügbar“ mit „Jetzt neu laden“. Asset-Version 20261238.

## 1.0.26 - Dezember 2026

- **Mobile Fußzeile kompakt:** Auf schmalen Bildschirmen (bis 720 px) ist die Fußzeile mit den Verlinkungen jetzt eine flache, horizontal scrollbare Zeile statt eines mehrzeiligen Blocks. Dadurch bleibt deutlich mehr Höhe für Karte und Spielbereich; alle Links (Quellen, Rechtliches, App installieren, Vorschlag, GitHub, Feedback-Hub, Updates/APK, QR-Aufkleber) bleiben erreichbar. Kein APK-Update nötig, die mobile App lädt die Website.

## 1.0.25 - Dezember 2026

- **Android-TV-Kartensteuerung:** Die TV-Variante zeigt jetzt ein großes, per D-Pad bedienbares Kartenfeld mit „−“ (verkleinern), „+“ (vergrößern), vier Verschiebe-Pfeilen und „⤢“ (Ausschnitt an alle Häuser anpassen). Die kleinen Leaflet-Zoomknöpfe werden auf TV ausgeblendet; zusätzlich reagieren `+`/`-`/`0` und Bild auf/ab. Nach „Karte öffnen“ liegt der Fokus direkt auf „Karte verkleinern“. Version 1.0.3 (Code 10003).

## 1.0.24 - Dezember 2026

- **Android-TV-Variante:** Zusätzliche TV-optimierte APK `band-und-bummel-android-tv-<version>.apk` mit Leanback-Launcher, TV-Banner (160×90 bis 480×270 px, aus dem Logo generiert), Landscape-Vollbild, Fokus auf dem WebView und eingebetteter D-Pad-/OK-Steuerung für Fernbedienungen (`android/assets/tv-nav.js`). Der Android-Workflow baut und veröffentlicht Mobil- und TV-APK; Versionsstand 1.0.2 (Code 10002).

## 1.0.23 - Dezember 2026

- **Safari-/Apple-Hinweise:** Installationsdialog, GitHub-Pages-Seite und README erklären jetzt auch macOS Safari (ab Safari 17 / macOS Sonoma: „Datei“ → „Zum Dock hinzufügen“), ältere Safari-Versionen (Lesezeichen oder Chrome/Edge) sowie iPhone/iPad („Teilen“ → „Zum Home-Bildschirm“; ab iOS 16.4 auch aus Chrome/Edge/Firefox/Orion). Safari feuert kein `beforeinstallprompt`, daher bleibt der Ein-Klick-Button dort ausgeblendet.

## 1.0.22 - Dezember 2026

- **Firefox-Hinweise:** Der Installationsdialog, die GitHub-Pages-Seite und die README erklären jetzt, dass Firefox kein `beforeinstallprompt` unterstützt: Unter Windows „Tab an Taskleiste anheften“, unter Android „Installieren“/„Zum Startbildschirm hinzufügen“, unter macOS/Linux Chrome/Edge oder Lesezeichen. Der „Jetzt installieren“-Button bleibt in Firefox ausgeblendet; Edge wird wie Chrome voll unterstützt.

## 1.0.21 - Dezember 2026

- **Browser-Installation (PWA):** Die GitHub-Pages-Projektseite zeigt jetzt einen eigenen Bereich „Im Browser als App installieren“ mit Anleitung für Desktop (Chrome/Edge), Android (Chrome) und iPhone/iPad (Safari); der Button öffnet `https://band-und-bummel.pages.dev/?install=1` und damit automatisch den Installationsdialog im Spiel. Die README beschreibt den Weg ebenfalls.

## 1.0.20 - Dezember 2026

- **README:** Das Band-&-Bummel-Logo wird auch auf der Repository-Startseite (GitHub-Repo) zentriert über der Überschrift angezeigt.

## 1.0.19 - Dezember 2026

- **GitHub-Pages-Landingpage:** Bindet das Band-&-Bummel-Logo (`logo.png`) zentriert über dem Titel sowie das Favicon ein; der Pages-Workflow kopiert beide Dateien mit in `_site/`.

## 1.0.18 - Dezember 2026

- **Kartenleiste aufgeräumt:** Die Vorschau/Lokal-Umschaltung („Datenbestand“) in der Kopfleiste der Kartenansicht ist entfernt; Spieler sehen dort nur noch die Stadtauswahl und die Menü-Links. Die Datenbestand-Auswahl im Startmenü bleibt bestehen.
- **Cache-Version:** Asset-Version auf `20261232` aktualisiert.

## 1.0.17 - Dezember 2026

- **Städte alphabetisch:** Die Stadtauswahl in der Kartenansicht und im Startmenü (sowie die Vorschlagsliste) sortiert die Städte jetzt deutsch-alphabetisch nach Namen, statt in der Reihenfolge der Registry-Datei.
- **Cache-Version:** Asset-Version auf `20261231` aktualisiert, damit die Änderung sofort geladen wird.

## 1.0.16 - Dezember 2026

- **QR-Aufkleber zum Ausdrucken:** Neue Druckvorlage `/qr-sticker.html` mit 8 Aufklebern (2 × 4, je 90 × 60 mm) auf A4, Druckbutton und Download des QR-Codes als SVG/PNG. Der QR-Code führt zur Spielseite `https://band-und-bummel.pages.dev/`, trägt das Band-&-Bummel-Logo in der Mitte (Fehlerkorrekturstufe H) und wird lokal per `npm run qr:generate` erzeugt (`public/qr/`); kein externer Dienst.
- **QR-Variante ohne Rahmen:** Zusätzlich `band-und-bummel-qr-plain.svg`/`.png` – randlos, mit transparentem Hintergrund und Logo in der Mitte, zum freien Platzieren (auf weißem Untergrund bzw. mit weißer Ruhezone). Beide Varianten werden beim Erzeugen automatisch auf Lesbarkeit geprüft; die Druckvorlage verlinkt die Variante als Download.
- **Verlinkung:** Die Fußzeile der Spielseite verlinkt den Aufkleber-Bogen mit Emoji-Icon („QR-Aufkleber“).
- **Tests erweitert:** 47 Tests prüfen zusätzlich das Dekodieren des QR-Codes (Ziel-URL), den Aufbau der Druckvorlage und die Verlinkung.

## 1.0.15 - Dezember 2026

- **Besucherzähler:** Startmenü und Fußzeile zeigen einen anonymen Gesamtzähler der Seitenaufrufe. Gezählt wird höchstens einmal pro Browser-Sitzung über `/api/visits` und die neue D1-Tabelle `visits` (`migrations/0003_visits.sql`); es werden keine Cookies, IP-Adressen oder Einzelbesuche gespeichert.
- **Datenschutz:** Der Dialog „Rechtliches & Datenschutz“ erklärt den Zähler; der Same-Origin-Schutz verhindert fremde Zählaufrufe, GET liefert den Stand nur lesend.
- **Tests erweitert:** 44 Tests prüfen zusätzlich Migration, API-Verhalten (GET/POST, Same-Origin, Methoden) und die Einbindung im Frontend.

## 1.0.14 - Dezember 2026

- **Bessere Touch-Bedienung:** Menü-, Startmenü-, Kopfzeilen- und Zufalls-Buttons sowie die Stadtauswahl sind auf Smartphones größer und leichter antippbar.
- **Android-Release automatisiert:** Der Workflow `Android-APK` baut und signiert die App bei Tags `v*` mit dem bestehenden Schlüssel, lädt die APK samt SHA-256-Prüfsumme ins GitHub-Release und kann manuell gestartet werden. Der Build funktioniert unter Windows und Linux; das Keystore-Passwort steht nicht mehr fest im Quelltext.
- **Aufgeräumt:** Nicht mehr benötigte Platzhalter-Logik aus Build- und Veröffentlichungsskripten entfernt.
- **Tests erweitert:** 43 Tests prüfen zusätzlich Automatisierungs-Workflows, PWA-Versionsgleichstand, Barrierefreiheits-Regeln, Quellenangaben der Vorschau-Kandidaten und das Fehlen interner Platzhalter.

## 1.0.13 – Dezember 2026

- **Eigenständige Agenten:** KI-Agenten dürfen Änderungen nach bestandenen Prüfungen selbstständig nach `main` übernehmen und damit die Veröffentlichung auslösen; die Hinweise in `AGENTS.md` wurden entsprechend angepasst.

## 1.0.12 – Dezember 2026

- **Automatische Veröffentlichung:** Ein neuer GitHub-Actions-Workflow veröffentlicht Änderungen auf `main` nach bestandenen Tests automatisch nach Cloudflare Pages, sobald die Secrets `CLOUDFLARE_API_TOKEN` und `CLOUDFLARE_ACCOUNT_ID` hinterlegt sind.
- **Agenten-Hinweise:** `AGENTS.md` beschreibt Arbeitsweise, Prüfungen, Projektregeln und Veröffentlichung für KI-Agenten.

## 1.0.11 – Dezember 2026

- **Impressum:** Der absichtliche Zusatz „1:50“ im Concordia-Spruch wurde wiederhergestellt.

## 1.0.10 – Dezember 2026

- **Öffentliche Inhalte bereinigt:** Interne Entwicklungs- und Recherche-Notizen, lokale Pfade, Konto-/Datenbankdetails und Zugangsdaten-Hinweise aus dem öffentlichen README entfernt; die technische Doku bleibt auf das Nötige beschränkt. Außerdem einen überzähligen Testwert im Impressum-Text der Website entfernt und die Kurzbeschreibung der Projektseite um iPhone/iPad/PWA ergänzt.

## 1.0.9 – Dezember 2026

- **README bereinigt:** Interne Entwicklungs-Hinweise zu Datenebenen und neuen Städten aus dem öffentlichen README entfernt; die Mitwirkenden-Hinweise stehen weiterhin gebündelt in `CONTRIBUTING.md`.

## 1.0.8 – Dezember 2026

- **Formulierung korrigiert:** Statt „Es werden keine echten Namen, Adressen, Farben oder Wappen erfunden.“ heißt es nun in README und Startmenü-Hinweis: Namen, Adressen, Farben und Wappen realer Verbindungen werden nicht erfunden, sondern nur mit belastbarer öffentlicher Quelle übernommen.

## 1.0.7 – Dezember 2026

- **Logo als Zurück-Link zur Startseite:** Ein Klick auf das Logo bzw. den Titel „Band & Bummel“ oben links öffnet wieder das Startmenü – der laufende Spielstand bleibt dabei erhalten.

## 1.0.6 – Dezember 2026

- **Unterstützen nur noch über den goldenen Herz-Button:** Die Textlinks „Projekt unterstützen“ in Startmenü, Fußzeile und Rechtsdialog wurden entfernt. Das goldene Herz-Overlay ist jetzt auch auf der Startseite sichtbar (über dem Startmenü) und bleibt im Spiel unten rechts. Die GitHub-Pages-Projektseite zeigt den Unterstützen-Button ebenfalls im goldenen Stil mit Herz-Icon.

## 1.0.5 – Dezember 2026

- **Emoji-Icons an den Verlinkungen:** Startmenü, Kopfzeile, Fußzeile, Rechtsdialog, GitHub-Pages-Projektseite und Offline-Seiten zeigen kleine Emojis vor den Linktexten (die „Unterstützen“-Links bleiben bewusst ohne Emoji).

## 1.0.4 – Dezember 2026

- **PWA-Aktualisierung korrigiert:** Der Service Worker arbeitet jetzt network-first statt cache-first – neue Versionen von HTML/CSS/JS kommen online sofort an, der Cache dient nur noch als Offline-Fallback. CSS/JS sind mit Versions-Tag eingebunden, damit auch bestehende Installationen das aktuelle Styling erhalten.
- **Unterstützen-Icon:** Das schwebende GoFundMe-Icon bleibt fest als Overlay unten rechts; Fußzeile und Seitenpanel halten genug Abstand, sodass keine Links oder Inhalte dauerhaft darunter liegen.

## 1.0.3 – Dezember 2026

- **GoFundMe-Verknüpfung:** Die Kampagne „Band & Bummel – Kartenbasiertes Strategiespiel“ (https://gofund.me/627f57ccf) ist jetzt auf der Website im Startmenü, in der Fußzeile, im Rechtsdialog und als schwebendes Herz-Icon unten rechts sowie auf der GitHub-Pages-Projektseite, im README, in der Issue-Vorlagen-Auswahl und auf den Offline-Seiten der Android-/iOS-App verlinkt. Spenden sind freiwillig und schalten keine Funktionen frei.

## 1.0.2 – Dezember 2026

- **Apple-Geräte / PWA:** Die Website ist jetzt als installierbare Progressive Web App eingerichtet (iOS-Meta-Tags, `manifest.webmanifest`, Service Worker `sw.js` mit App-Shell-Cache und Offline-Fallback). Auf iPhone/iPad in Safari über „Teilen“ → „Zum Home-Bildschirm“ installierbar – ohne App Store.
- **Dialog „Als App installieren“** auf der Website (Startmenü/Fußzeile) mit Anleitungen für iPhone/iPad, Android und Desktop; nutzt `beforeinstallprompt`, wo verfügbar.
- **Native iOS-App-Quelle unter `ios/`:** Swift-/`WKWebView`-Wrapper (iOS 15.0+, iPhone & iPad, Bundle `de.bandundbummel.app`), Offline-Seite, App-Icon und XcodeGen-Projektdefinition; GitHub-Actions-Workflow `.github/workflows/ios.yml` prüft den Simulator-Build.

## 1.0.1 – Dezember 2026

- GitHub-Projektseite (https://schwalberaser.github.io/band-und-bummel/) und GitHub-Repository sind jetzt auf der Website im Startmenü, in der Kopfzeile, in der Fußzeile und im Rechtsdialog verlinkt.
- Neue Funktion **„Haus oder Bund vorschlagen“**: Formular auf der Website (Startmenü, Fußzeile, Rechtsdialog und Hinweis bei Städten ohne Häuser) erzeugt ein vorausgefülltes GitHub-Issue; zusätzlich neue GitHub-Issue-Vorlage `vorschlag_haus_bund.yml` und Eintrag im Feedback-Hub.
- Android-App: Offline-Seite enthält Links zu GitHub-Seite, GitHub-Repository, Feedback-Hub und Vorschlagsformular; Links mit `target="_blank"` öffnen zuverlässig im Systembrowser. Version 1.0.1 (Code 2).

## 1.0.0 – Dezember 2026

Erster öffentlicher Projektstand mit Website, Online-Konto-Backend und Android-App.

### Website & Spiel

- Kartenbasiertes Spiel mit 9 Städten (Göttingen, Tübingen, Heidelberg, Marburg, Bonn, Jena, Erlangen, Freiburg, Würzburg) und interaktiver Leaflet-/OpenStreetMap-Karte inklusive SVG-Fallback.
- Routenwahl mit beliebig vielen Häusern (Karte, Liste, Suche, Reihenfolge, Zufallsroute), frei wählbarer Startzeit, Fußwegberechnung mit Haversine-Fallback und animierter Wegführung.
- 10 datengetriebene Etikette-Entscheidungen mit animierten SVG-Szenen, Glossar mit 25 Begriffen, Lexikon mit Quellenangaben und Bummelbuch.
- Highscore-System: Top 10 mit Bierspitz und optionalem Bund; Bewertung aus **Ruf 50 %, Stimmung 35 %, Maßhalten 15 %**.
- Smartphone-Layout: Karte klappt nach der ersten Hausauswahl bzw. nach einer Zufallsroute automatisch ein und gibt den Interaktionsbereich frei; über „Karte einblenden“ jederzeit wieder öffnungsbar.
- Seitenreiter am Desktop per Ziehgriff verbreiterbar; Barrierefreiheit (Skip-Link, Tastaturbedienung, `prefers-reduced-motion`, ARIA) und sichere Header (CSP, HSTS u. a.).
- Startmenü mit integriertem „Band & Bummel“-Logo, eigenem Favicon/App-Icon/Manifest und überarbeitetem Impressum/Grußtext.

### Online-Konten & Backend

- Minimale Spielerkonten auf Cloudflare Pages Functions + D1: eindeutiger Bierspitz (Groß-/Kleinschreibung egal), Passwort als PBKDF2-SHA256-Hash, optionaler Bund, Top-10-Highscores; keine E-Mail nötig.
- Anmeldung direkt auf der Startseite sowie im Seitenreiter „Login“/„Konto“; Konto-Verwaltung mit Bund-Änderung, Abmeldung und kontobezogenem Löschen.
- Gehärtete Sitzungen (HttpOnly-/SameSite-/Secure-Cookie, 30 Tage, Token nur als Hash gespeichert), Same-Origin-Prüfung, Rate-Limiting in D1 und HSTS.
- Gastmodus bleibt vollständig lokal in `localStorage` nutzbar; ohne Backend zeigt die Seite einen Hinweis statt der Anmeldefelder.
- Datenschutzfreundlich: kein Tracking, keine Werbung, keine externen Skript-CDNs.

### Android-App

- Schlanker WebView-Wrapper für die Live-Website (`android/`), Paket `de.bandundbummel.app`, Version 1.0.0, Android 7.0+ (minSdk 24, targetSdk 34).
- Eigene Launcher-Icons aus dem Projektlogo, dunkler Ladehintergrund, Zurück-Taste als WebView-Verlauf, externe Links im Systembrowser.
- Eigene Offline-Seite mit „Erneut versuchen“, ausschließlich HTTPS, nur Internet-Berechtigung.
- Reproduzierbarer Build ohne Gradle: `node android/build.mjs` (JDK + Android SDK erforderlich), Ausgabe als signierte APK unter `release/`.

### Projekt & Community

- GitHub-Repository als Info- und Feedback-Hub mit Issue-Vorlagen (Fehler, Feedback, Idee, Datenhinweis), GitHub Discussions (Feedback-Hub mit Kategorien für Allgemeines, Ideen, Fragen, Umfragen, Show and tell und Ankündigungen), Pull-Request-Vorlage, Security-Hinweisen und CI-Prüfung.
- Android-APK steht über GitHub-Releases zum Download bereit.

### Bekannte Einschränkungen

- Impressum enthält bewusst keinen formalen Kontaktblock (nur Grußtext, Concordia-Spruch und Original-TVC-Zirkel).
- Die Domain `bandundbummel.de` ist noch nicht registriert; die Website läuft unter https://band-und-bummel.pages.dev.
- Jena hat derzeit 5 Kandidaten; für die übrigen Städte liegen keine verifizierten Rohdatensätze vor. Alle Web-Kandidaten bleiben `verified: false`.
