MatchTagger Web V4 - iOS 12
===========================

Neu in V4:
- eleganter Dark-Mode in neutralem Dunkelgrau
- deutlich größere Live-Spieluhr
- Live-Spielstand; jeder Event-Tag mit exakt dem Namen "Tor" erhöht automatisch
  den Spielstand des aktuell ausgewählten Teams
- Löschen eines Tor-Tags korrigiert den Spielstand automatisch
- Anstoßzeit im Startbildschirm
- Teamfarben im Startbildschirm auswählbar; aktive Team-Auswahl übernimmt die Farbe
- Spielformate reduziert auf 2x45, 2x40, 2x35, 3x30 und frei definierbar
- Live-Steuerung oberhalb der Team-Auswahl; Team-Auswahl direkt über dem Code-Board
- einzelne Tags können direkt in "Letzte Tags" gelöscht werden
- Code-Board-Editor kennt Event- und durchgehende Tags sowie drei Reihen

Standard Spiel:
Reihe 1 - Durchgehend:
  Ballbesitz | Pressing | Defensivspiel | Umschalten
Reihe 2 - Events:
  Abstoß (-10/+10) | Freistoß (-5/+30) | Eckball (-5/+30) | Einwurf (-5/+10)
Reihe 3 - Wichtige Events:
  Tor (-30/+5) | Chance (-20/+10) | Torschuss (-10/+5) | Spezial (-20/+10)

DURCHGEHENDE TAGS:
- Beim Antippen beginnt ein Zeitbereich.
- Der aktuell aktive durchgehende Tag bleibt bestehen, wenn normale Event-Tags gesetzt werden.
- Erst ein anderer durchgehender Tag beendet den bisherigen Bereich und startet einen neuen.
- Beim Abschnittswechsel oder Spielende wird der aktive Bereich automatisch geschlossen.
- Wird der zuletzt aktive durchgehende Tag gelöscht, wird der vorherige Bereich nach Möglichkeit
  wieder geöffnet. So lassen sich Fehlbedienungen sinnvoll korrigieren.
- Im XML werden Start und Ende als echte Zeitspanne exportiert.

UPDATE AUF GITHUB PAGES:
1. Alle Dateien aus diesem Ordner in das bestehende MatchTagger-Repository hochladen.
2. Vorhandene Dateien ersetzen und Commit changes drücken.
3. Einige Minuten warten.
4. Auf dem iPad MIT Internet die Seite in Safari öffnen und neu laden.
5. Oben rechts muss "V4" erscheinen.
6. Danach Home-Screen-App schließen/neu öffnen und Offline-Modus testen.

MIGRATION:
- vorhandene V3-Spiele werden nach Möglichkeit übernommen.
- vorhandene V3-Code-Boards werden übernommen.
- das Board mit ID "standard" wird beim ersten V4-Start bewusst auf das neue V4-Standardboard aktualisiert.
- eigene Boards bleiben erhalten.
