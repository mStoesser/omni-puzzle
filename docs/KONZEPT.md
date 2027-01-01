# Konzept

## Vision

Eine Rätsel-Plattform, die im Browser und auf dem Handy läuft. Sie unterstützt viele verschiedene
Rätseltypen. Das Besondere daran: **Jeder kann mit wenig Aufwand eigene Rätsel bauen** und sie mit
Freunden teilen oder öffentlich bereitstellen.

Drei Säulen:

1. **Spielen:** Rätsel lösen, mit einfacher und angenehmer Bedienung auf Touch und Desktop.
2. **Bauen:** Pro Rätseltyp ein Editor, der ohne Anleitung verständlich ist, mit sofortigem Probespielen.
3. **Teilen:** In Phase 1 per Link (ohne Server), ab Phase 2 über eine öffentliche Galerie.

## Rahmen

- Hobbyprojekt, eine Person entwickelt.
- Möglichst wenige Abhängigkeiten, Webstandards bevorzugt.
- Keine App-Store-Veröffentlichung geplant; die PWA reicht. Später optional per Capacitor möglich.

## Qualitätsprinzipien für nutzergenerierte Rätsel

- **Nur lösbare Rätsel werden geteilt.** Vor dem Teilen muss der Ersteller sein Rätsel selbst einmal
  lösen (Prinzip „Super Mario Maker“). Wo ein Solver existiert, prüft er zusätzlich automatisch.
- **Schwierigkeit wird gemessen statt geschätzt**, wo möglich, z. B. über die minimale Zuganzahl aus dem Solver.
- **Einfach vor mächtig:** Der Editor deckt 90 % der Fälle mit wenigen Werkzeugen ab. Spezialoptionen kommen später.

## Rätseltypen-Katalog

Status: **MVP** = Phase 1, **Phase 3** = eingeplant (siehe ROADMAP.md), **umgesetzt** = in Phase 3 fertig, **später** = Kandidat für spätere Phasen.

### Bewegung / Schieben
| Typ | Beschreibung | Status |
|---|---|---|
| Rush Hour | Blöcke gleiten in ihrer Achse; der Ziel-Block muss zum Ausgang | **MVP** |
| Klotski | Wie Rush Hour, aber Blöcke bewegen sich in alle Richtungen und haben verschiedene Formen | **umgesetzt** (M19) |
| Sokoban | Kisten auf Zielfelder schieben | **umgesetzt** (M18) |
| Eis-Rutschen | Spielfigur rutscht, bis sie anstößt | **umgesetzt** (M17) |
| Schiebepuzzle (15er) | Kacheln in die richtige Reihenfolge bringen | **umgesetzt** (M66) |
| Farbgläser (Water-Sort) | Farben in Gläsern sortieren | **umgesetzt** (M61) |
| Türme von Hanoi | Scheiben umstapeln, mit frei wählbarem Start und Ziel | **umgesetzt** (M70) |
| Roboter programmieren | Befehle zu einem Programm legen, das den Roboter ans Ziel bringt | **umgesetzt** (M79) |
| Formen legen | Teile drehen und eine Figur lückenlos füllen | **umgesetzt** (M81) |
| Zahnräder | Räder einsetzen, bis sich die Ziele richtig herum drehen | **umgesetzt** (M83) |

### Licht / Strahlen
| Typ | Beschreibung | Status |
|---|---|---|
| Laser & Spiegel | Spiegel drehen, damit der Laser alle Ziele trifft | **MVP** |
| Laser-Erweiterungen | Strahlteiler, Farbfilter, Portale, Spiegel aus einem Inventar platzieren | **umgesetzt** (M23: Inventar, Strahlteiler, Farben); Portale **später** |
| Lights Out | Klick schaltet Feld und Nachbarn um; alles soll aus sein | **umgesetzt** (M20) |

### Verbinden
| Typ | Beschreibung | Status |
|---|---|---|
| Rohre / Leitungen | Rohrstücke drehen, bis alles verbunden ist | **umgesetzt** (M21) |
| Farbwege (Flow) | Gleiche Farben verbinden, ohne Kreuzungen | **umgesetzt** (M54) |
| Ein Strich | Figur nachzeichnen, ohne abzusetzen; auch mit Einbahnstraßen | **umgesetzt** (M69) |
| Logikgatter | Schalter so stellen, dass die Lampen leuchten | **umgesetzt** (M75) |

### Logik-Gitter
Nonogramm/Picross: **umgesetzt** (M22). Sudoku: **umgesetzt** (M62). Zelte & Bäume: **umgesetzt** (M65). Binairo: **umgesetzt** (M67). Minensuche ohne Raten: **umgesetzt** (M68). Brücken: **umgesetzt** (M71). Rundweg: **umgesetzt** (M72). Rechen-Sudoku (KenKen): **umgesetzt** (M73). Kakuro: **umgesetzt** (M74). Einstein-Rätsel: **umgesetzt** (M80). Code knacken (Mastermind): **umgesetzt** (M82).

### Wort, Wissen, Text
| Typ | Beschreibung | Status |
|---|---|---|
| Quiz | Single/Multiple Choice, Freitext, Zahl mit Toleranz | **MVP** |
| Geheimschrift | Verschlüsselten Text entziffern: verschobenes Alphabet, vertauschte Buchstaben, Geheimzeichen | **umgesetzt** (M63) |
| Wortsuche | Versteckte Wörter im Buchstabengitter finden, übrige Buchstaben als Lösungswort | **umgesetzt** (M64) |
| Kreuzworträtsel | Eigene Wörter und Fragen, das Gitter entsteht von selbst, Lösungswort möglich | **umgesetzt** (M77) |
| Zuordnen & Sortieren | Eigene Begriffe: Paare, Reihenfolge, Gruppen, verborgene Gruppen | **umgesetzt** (M78) |
| Buchstabensalat | | später |

### Bild
Schiebepuzzle mit Zahlen oder eigenem Foto: **umgesetzt** (M66). Fehlersuchbild mit eigenen Fotos oder
gezeichneter Szene: **umgesetzt** (M76). Wimmelbild, langsam aufgedecktes Bild: **später** (Bilder brauchen das Backend aus Phase 2).

### Meta: Rätsel-Ketten / Escape-Modus (Phase 3, M24)
Mehrere Rätsel werden zu einer Kette verknüpft. Die Lösung eines Rätsels (z. B. ein Code) schaltet das nächste frei.
Das ist das langfristige Alleinstellungsmerkmal.
In Phase 3 besteht eine Kette aus veröffentlichten Galerie-Rätseln; Lösen schaltet das nächste frei, Texte pro Schritt
erzählen die Geschichte (**umgesetzt in M24**). Codes, die ein Schloss öffnen, kommen später.

Einzelne Rätsel können ein Ergebnis zeigen (Code, Text oder Link), wenn man sie im Escape-Modus spielt (**M42**).

### Meta: Escape-Raum (Phase 6)
Ein Point-and-Click-Escape-Spiel: Räume sind Hintergrundbilder (16:9), auf denen Klickbereiche liegen. Ein Tipp öffnet
ein Rätsel, ein Code-Schloss, ein Detailbild oder einen Text, führt in einen anderen Raum oder zum Sieg. Schalter, die
nur angehen, merken sich den Fortschritt und machen Bereiche abhängig davon sichtbar. Die Rätsel stecken im
Escape-Raum selbst. Gegenstände im Raum und das Licht ändern sich mit Schaltern (M55), Spieler finden Dinge und benutzen sie
(Inventar, M56). Gruppen können gemeinsam spielen, jeder am eigenen Handy (M47).

### Warum genau diese drei für das MVP?
Quiz (textbasiert, ohne Raster), Laser (Strahlberechnung, Drehen) und Rush Hour (Ziehen, Zustandssuche)
sind absichtlich sehr verschieden. Wenn die Plugin-Schnittstelle diese drei sauber trägt, trägt sie auch den Rest.

## Vorbilder

- **PuzzleScript:** Web-Engine für Sokoban-artige Rätsel mit Teilen per Link.
- **puzz.link / pzv.jp:** Editoren für viele Logikrätsel; das ganze Rätsel steckt in der URL.
- **Simon Tatham's Portable Puzzle Collection:** viele Typen, einheitlich umgesetzt, Browser und Mobil.
- **Super Mario Maker:** Bauen, Teilen, Entdecken; Hochladen erst nach eigenem Durchspielen.
- **Baba Is You, Levelhead:** Level-Editoren mit Community.
- **Kahoot, Quizlet:** Quiz und Teilen mit Gruppen.
- **ThinkFun Laser Maze / Rush Hour, Flow Free, Unblock Me:** Vorbilder für einzelne Typen.
