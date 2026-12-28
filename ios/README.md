# Band & Bummel für iPhone und iPad

Es gibt zwei Wege, Band & Bummel auf Apple-Geräten zu nutzen:

## 1. Sofort ohne Mac: Installierbare PWA (empfohlen für die meisten)

Die Website https://band-und-bummel.pages.dev ist als installierbare Progressive Web App eingerichtet (Manifest, Apple-Touch-Icon, Service Worker, Offline-Fallback):

1. Auf dem iPhone/iPad in **Safari** öffnen.
2. Auf **Teilen** (Quadrat mit Pfeil) tippen.
3. **„Zum Home-Bildschirm“** wählen und **„Hinzufügen“** antippen.
4. Band & Bummel startet über das eigene Icon im Vollbild – inklusive lokalem Speicher für Bummelbuch/Spielerprofil und Online-Konto.

Das funktioniert ohne App Store, ohne Mac und ohne Apple-Developer-Konto. Auf der Website erklärt der Dialog **„App installieren“** (Startmenü/Fußzeile) die Schritte für iPhone/iPad, Android und Desktop.

## 2. Native iOS-App (WKWebView-Wrapper, Xcode erforderlich)

Unter `ios/` liegt der Quellcode einer schlanken nativen App, die die Live-Website in einem `WKWebView` öffnet:

- `BandUndBummel/AppDelegate.swift` – App-Einstieg
- `BandUndBummel/WebViewController.swift` – WebView, Fortschrittsanzeige, externe Links im Systembrowser, Offline-Seite
- `BandUndBummel/Info.plist` – Bundle `de.bandundbummel.app`, Version 1.0.0 (Build 1), iOS 15.0+, iPhone & iPad
- `BandUndBummel/offline.html` – Offline-Seite mit Links zu Website, GitHub und Vorschlagsfunktion
- `BandUndBummel/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png` – App-Icon aus dem Projektlogo
- `project.yml` – Projektdefinition für [XcodeGen](https://github.com/yonaskolb/XcodeGen)

### Bauen auf einem Mac

Voraussetzungen: macOS mit Xcode 15 oder neuer, optional XcodeGen (`brew install xcodegen`).

```bash
cd ios
xcodegen generate
open BandUndBummel.xcodeproj
```

In Xcode das Ziel `BandUndBummel` auswählen, ein eigenes Team/Bundle-ID setzen (Signing & Capabilities) und auf einem iPhone/iPad oder Simulator starten.

Alternativ per Kommandozeile für den Simulator (ohne Signatur):

```bash
cd ios
xcodegen generate
xcodebuild -project BandUndBummel.xcodeproj -scheme BandUndBummel \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' \
  CODE_SIGNING_ALLOWED=NO build
```

### Veröffentlichung im App Store / TestFlight

Dafür werden ein kostenpflichtiges Apple-Developer-Programm-Konto, ein Mac mit Xcode sowie eigene Signing-Zertifikate und Provisioning-Profile benötigt. Die App ist bewusst ein schlanker Wrapper um die Live-Website; für die App-Review sind Datenschutzangaben (keine Werbung/kein Tracking, optionale Online-Konten mit Cloudflare D1) und die bestehende Datenschutzerklärung auf der Website relevant.

Der Workflow `.github/workflows/ios.yml` prüft bei Änderungen unter `ios/` automatisch, dass das Projekt mit XcodeGen erzeugt und für den iOS-Simulator gebaut werden kann.
