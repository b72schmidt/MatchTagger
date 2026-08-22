MatchTagger Web V3 - iOS 12 / Spieltag
======================================

V3 enthält:
- Startbildschirm vor jedem Spiel
- Datum, Spielname, Team A, Team B, Wettbewerb und Heim/Auswärts/Neutral
- Spielformate 2x45, 2x40, 2x35, 2x30, 3x30, 3x20, 4x15 und Benutzerdefiniert
- Gespeicherte Code-Boards
- Standardboards für Standard Spiel, Offensivanalyse, Defensivanalyse, Pressing,
  Standards, Spielerbeobachtung, Torwart und Training
- Code-Board Editor
- pro Code eigener Vorlauf und Nachlauf
- Board duplizieren, neu anlegen, bearbeiten und löschen
- Code-Boards als JSON sichern und wieder importieren
- Live-Tagging mit Team A / Team B
- große Tag-Buttons mit Zähler und individuellem Zeitfenster
- Start/Pause, nächster Abschnitt, +/- 1 Sekunde und Undo
- automatische Warnung beim Erreichen der Abschnittszeit
- lokale Speicherung nach jedem Tag und jeder wichtigen Änderung
- Wiederaufnahme eines gespeicherten/unbeendeten Spiels
- Zusammenfassung mit Tag-Auswertung für beide Teams
- Sportscode-artiger XML-Export inkl. Period-, Team- und Match-Clock-Labels
- Offline-Cache für iOS 12 (Service Worker + AppCache)

WICHTIG ZUR UHR:
- Die sichtbare Match Clock orientiert sich am gewählten Spielformat.
- Beim Wechsel zum nächsten Abschnitt springt die sichtbare Match Clock auf den
  regulären Start dieses Abschnitts (z.B. 45:00 für die 2. Halbzeit).
- Intern wird zusätzlich eine durchgehende aktive Timeline geführt. Diese wird
  für die XML-Start-/Endzeiten verwendet und verhindert überlappende XML-Zeiten,
  falls ein Abschnitt länger als die reguläre Zeit läuft.
- Pausen zwischen Abschnitten werden nicht zur XML-Timeline addiert.

UPDATE AUF GITHUB PAGES:
1. Alle Dateien aus diesem Ordner in dein bestehendes MatchTagger-Repository hochladen.
2. Vorhandene Dateien ersetzen und Commit changes drücken.
3. 1-5 Minuten warten.
4. Auf dem iPad MIT Internet die GitHub-Pages-Seite in Safari öffnen.
5. Wenn noch V2 erscheint, Seite neu laden, schließen und nochmals öffnen.
6. V3 ist am sichtbaren "V3"-Badge oben rechts und am Startbildschirm erkennbar.
7. Danach wieder offline testen.

DATEN:
- Spiele und Code-Boards bleiben lokal im Browser/iPad.
- V2-Spieldaten mit vorhandenen Tags werden beim ersten V3-Start nach Möglichkeit
  als gespeichertes V3-Spiel übernommen.
- Bei "Neues Spiel" werden Code-Boards NICHT gelöscht.
