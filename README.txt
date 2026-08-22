MatchTagger Web v1 – für iPad/iOS 12.5.8
========================================

Enthalten:
- Live-Spieluhr mit Start/Pause
- H1/H2
- frei editierbare Tag-Buttons
- lokale Speicherung im Browser/Home-Screen-App
- letzter Tag löschen
- Sportscode-artiger XML-Export
- XML anzeigen/kopieren als iOS-12-Fallback
- Offline-Paket mit Service Worker + AppCache-Fallback

WICHTIG: Für eine echte Home-Screen-Web-App muss der Ordner einmal über HTTPS bereitgestellt werden.
Einfaches Öffnen von index.html aus der Dateien-App reicht für die Offline-Installation nicht zuverlässig.

INSTALLATION AUF IOS 12:
1. Den Inhalt dieses Ordners auf einen HTTPS-Webspace laden (z.B. GitHub Pages, Netlify, eigener Webspace).
2. Die URL in Safari auf dem iPad öffnen.
3. Teilen -> Zum Home-Bildschirm.
4. Die neue MatchTagger-App vom Home-Bildschirm NOCH EINMAL MIT INTERNET öffnen.
   iOS 12 trennt teils den Cache der Home-Screen-App vom Safari-Cache; dieser erste Start primt den Offline-Cache.
5. App schließen, Flugmodus einschalten und erneut öffnen. Sie sollte nun offline starten.

XML AUF IOS 12:
- "XML exportieren" versucht das XML in Safari zu öffnen. Dort: Teilen -> In Dateien sichern.
- Falls das auf dem Gerät nicht klappt: "XML anzeigen" oder "XML kopieren" verwenden.

Daten:
- Alle Tags bleiben lokal auf dem Gerät (localStorage).
- Keine Cloud, kein Login, kein Server-Backend.
- Vor wichtigen Spielen empfiehlt sich ein kurzer Offline-Test.
