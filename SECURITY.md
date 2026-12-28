# Sicherheit

## Unterstützte Versionen

Sicherheitsrelevante Korrekturen werden für den aktuellen `main`-Stand der Website (https://band-und-bummel.pages.dev) und die jeweils neueste Android-App-Version bereitgestellt.

## Sicherheitslücke melden

Bitte melde Sicherheitslücken **nicht öffentlich** über Issues, Diskussionen oder Pull Requests.

Nutze stattdessen die vertrauliche Funktion von GitHub:

1. Öffne das Repository auf GitHub.
2. Wechsle zu **Security → Advisories → Report a vulnerability** (bzw. „Sicherheitslücke melden“).
3. Beschreibe die Lücke mit Schritten zum Nachstellen, möglicher Auswirkung und ggf. betroffenen Bereichen.

Falls die vertrauliche Meldung über GitHub nicht verfügbar ist, erstelle bitte ein öffentliches Issue **ohne technische Details** mit der Bitte um einen privaten Kontaktweg.

## Was gehört in eine Meldung?

- Betroffener Bereich (Website, Online-Konto/API, Android-App, Build-Skripte)
- Reproduktionsschritte oder Proof of Concept
- Mögliche Auswirkung (z. B. Zugriff auf fremde Konten, Preisgabe von Daten)
- Falls bekannt: Vorschlag zur Behebung

Bitte **keine** echten Zugangsdaten, Session-Cookies oder personenbezogenen Daten Dritter mitschicken. Wenn ein Testkonto nötig ist, lege bitte ein Wegwerf-Konto an und nenne es nur in der vertraulichen Meldung.

## Umfang

Im Geltungsbereich liegen:

- die Website und ihre Cloudflare-Pages-Functions (`functions/api/…`)
- die D1-gestützten Online-Konten und Highscores
- die Android-App (`android/`) und die Build-/Veröffentlichungsskripte

Nicht im Geltungsbereich liegen Dienste Dritter wie OpenStreetMap-Kartenkacheln, OSRM oder GitHub selbst.

## Ablauf

Sicherheitsmeldungen werden nach Möglichkeit zeitnah geprüft und beantwortet. Es gibt kein Bug-Bounty-Programm und keine zugesagte Vergütung. Bitte gib uns eine angemessene Frist zur Behebung, bevor du Details veröffentlichst.
