# Schulplan für iPhone und iPad

Hier liegt das Xcode-Projekt für **Schulplan** (Lehrkräfte) und **Schulplan Kids** (Schüler:innen und Eltern).
Beide Apps zeigen dieselbe Oberfläche wie Android, Windows, Mac und Web – alle Daten bleiben auf dem Gerät.

## Warum gibt es die IPA-Datei nicht direkt zum Download?

Apple erlaubt das Bauen von iPhone-Apps nur auf einem Mac mit Xcode, und jede App muss vor der Installation
mit einer Apple-ID signiert werden. Deshalb gibt es drei Wege:

### 1. Am schnellsten – ohne Apple-Konto: Web-App
Auf dem iPhone/iPad in **Safari** öffnen und über **Teilen → Zum Home-Bildschirm** hinzufügen:

- Schulplan: `https://superali99-tech.github.io/Schul-Organisation-App/app/`
- Schulplan Kids: `https://superali99-tech.github.io/Schul-Organisation-App/kids/`

Die Web-App funktioniert offline und speichert alles nur im Browser des Geräts.

### 2. IPA über GitHub bauen lassen (ohne eigenen Mac)
1. Auf GitHub: **Actions → „iOS-Apps (IPA)“ → Run workflow**. Der Knopf erscheint erst, wenn der Workflow im Standard-Branch liegt (Branch vorher zusammenführen). Alternativ startet der Bau automatisch, sobald ein Tag wie `v2.9.0` gepusht wird.
2. Nach ca. 10 Minuten unter **Artifacts** `Schulplan-iOS-IPA` herunterladen (enthält `Schulplan.ipa` und `SchulplanKids.ipa`).
3. Mit **AltStore** oder **Sideloadly** auf das iPhone/iPad installieren – die App wird dabei mit deiner Apple-ID signiert.
   Mit einer kostenlosen Apple-ID läuft die Signatur nach 7 Tagen ab (AltStore erneuert sie automatisch).

### 3. Auf dem Mac mit Xcode
```sh
brew install xcodegen
cd ios
./prepare-www.sh        # kopiert die Oberfläche (für Kids mit eigener Kennung)
xcodegen generate
open Schulplan.xcodeproj
```
In Xcode unter **Signing & Capabilities** dein Team wählen, Schema **Schulplan** oder **SchulplanKids** auswählen und auf dem Gerät starten.

## App Store / TestFlight
Dafür brauchst du eine Mitgliedschaft im Apple Developer Program (99 € pro Jahr).
Wichtig: Digitale Abos wie **Schulplan Pro** müssen in iOS-Apps grundsätzlich über Apples In-App-Kauf laufen.
Die iOS-App blendet den Kauf-Button deshalb aus; Testphase und Pro-Schlüssel funktionieren.
Für die Kinder-App gelten im App Store die Regeln der Kategorie „Kids“ bzw. für Apps, die sich an Kinder richten.

## Technik
- `Shared/` – Swift-Hülle mit WKWebView (eigene Adresse `app://schulplan/`, damit der Speicher erhalten bleibt),
  Downloads → Teilen-Menü, „Öffnen in …“ für Update-Dateien, Kamera für QR-Codes.
- `project.yml` – Projektbeschreibung für XcodeGen (iOS 15 oder neuer, iPhone und iPad).
- `prepare-www.sh` – kopiert `app/src/main/assets/www` nach `build/full/www` und `build/kids/www`.
