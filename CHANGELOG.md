# Änderungen / Updates

Alle wichtigen Änderungen an **Band & Bummel – Tradition, Route & Comment**. Neueste Einträge stehen oben. Die Veröffentlichung größerer Stände und der Android-APK erfolgt über GitHub-Releases.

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
