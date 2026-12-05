# Escape-Raum-Editor – UX/UI-Spezifikation

Stand: 04.12.2026. Diese Spec beschreibt den überarbeiteten Editor für Escape-Räume.
Sie baut auf der Design-Übergabe der App-Hülle auf: `tokens.css` und `DESIGN_SPEC.md` aus `knobelkiste-design-handoff`.
Bilder aller Screens liegen in `screenshots/`, die Entwurfsquellen in `design-source/` (siehe README).

**Was gleich bleibt:**

- Datenmodell und Spiellogik: Räume, Flächen, Effekte, Schalter, Schlösser, Ansichten, eingebettete Rätsel.
- Die automatische Prüfung (Erreichbarkeit, Sackgassen).
- Speichern und Sync.
- Die Perspektive des Baukastens: Fluchtpunkt bei (800, 270) in 1600 × 900, Rückwand auf 70 %.

**Was sich ändert:** Aufbau, Hierarchie, Bedienung und Darstellung.

---

## 1. Leitideen

1. **Die Bühne ist immer sichtbar.** Ob Fläche, Schloss, Schalter oder Story: Das Raumbild bleibt in der Mitte. Bearbeitet wird in einem Panel daneben bzw. darunter.
2. **Eine Auswahl, ein Panel.** Es gibt genau eine aktuelle Auswahl. Das Eigenschaften-Panel zeigt immer genau diese Auswahl. Die bisherigen Tabs (Rooms / Puzzles / Locks / …) entfallen.
3. **Struktur statt Tabs.** Alles, was im Escape-Raum existiert, steht in einem Baum (Abschnitt 4.2), mit Problem-Markierungen direkt an den Einträgen.
4. **Logik als lesbare Sätze.** Effekte, Bedingungen und Verweise werden als Sätze bzw. Chips dargestellt („Schloss ‚Truhe‘ öffnen“, „solange ‚Truhe offen‘ aus“), nicht als nackte Selects.
5. **Verweise in beide Richtungen.** Jedes Objekt zeigt, wer es benutzt. Verweisende Flächen leuchten auf der Bühne.
6. **Prüfung als Status, nicht als Seitenleiste.** In der Kopfzeile steht ein Status-Knopf, ein Klick öffnet das Prüf-Panel.

## 2. Tokens (Ergänzungen)

Neue Tokens stehen in `tokens-escape.css`. Sie ergänzen das bestehende `tokens.css` und ersetzen es nicht.

| Token | Dunkel | Einsatz |
|---|---|---|
| `--kk-type-escape` / `-tint` | #F59AC6 / 14 % | Typfarbe Escape-Raum. Außerdem Markierung „verweist auf Auswahl“ |
| `--kk-warn` / `-tint` / `-line` | #FFA057 | Probleme in Prüfung, Struktur und auf der Bühne. Bewusst nicht Gelb, denn Gelb ist Marke und Auswahl |
| `--kk-select` | = `--kk-brand` | Auswahl auf der Bühne (Rahmen + Griffe) |
| `--kk-fx-*` | siehe Datei | Farben der Effekt-Typen (Abschnitt 6) |

Für helle Varianten gilt die Regel aus `DESIGN_SPEC.md`: dunklere Töne mit mindestens 4.5:1 Kontrast als Text.

## 3. Layout & Breakpoints

| Breite | Layout | Screenshot |
|---|---|---|
| **≥ 1200 px (Desktop)** | 3 Spalten: Struktur (240–280 px) · Bühne (flex) · Panel (320–360 px). Kopfzeile darüber | 1–4 |
| **768–1199 px (Tablet)** | Struktur wird zur Symbolleiste links (76 px) mit Flyout. Panel rechts (320 px), ausblendbar. Panel-Inhalt in Reitern (Aktion / Sichtbar / Name) | 5 |
| **< 768 px (Handy)** | Bühne oben in voller Breite. Struktur als Panel von links, Eigenschaften als Fenster von unten. **Keine** eigene Tab-Leiste unten | 6–8 |

Im Editor ist die Tab-Leiste der App immer ausgeblendet (Fokus-Modus). Zurück geht es mit „Schließen“ (✕) oben links.

## 4. Bereiche im Einzelnen

### 4.1 Kopfzeile (`EscTopbar`)

Von links nach rechts:

- **Schließen (✕).**
- **Typ-Label und Titel:** „ESCAPE-RAUM · automatisch gespeichert“ in `--kk-type-escape`, darunter der Titel. Antippen benennt um.
- **Rückgängig / Wiederholen.** Neu: Das gibt es heute noch nicht. Strg+Z / Strg+⇧+Z.
- **Segment Bauen | Probespielen.**
- **Prüf-Status-Knopf**, drei Zustände (Abschnitt 7).
- **Teilen.** Deaktiviert, bis der Raum verifiziert ist, dann gelb (primär).

Am Handy sieht die Kopfzeile so aus: Schließen · Titel · Rückgängig · kompakter Status („! 2“) · Probespielen (▶). Teilen kommt dort aus dem Prüf-Panel.

### 4.2 Struktur (`EscOutline`)

- **Suchfeld** oben.
- **Abschnitte:** Räume · Rätsel · Schlösser · Ansichten · Schalter. Jeder hat Überschrift mit Anzahl und ein „+“. Bei Rätsel heißt es „aus Bibliothek“.
- **Räume** zeigen Mini-Vorschau, Name und Start-Fahne. Aufgeklappt stehen darunter ihre **Flächen**, eingerückt, mit einer Kurzinfo rechts: „→ Flur“, „Schloss“, „Ansicht“ – oder in `--kk-warn` „keine Aktion“.
- **Andere Objekte** haben links einen Farbpunkt im Effekt-Farbton und rechts eine Kurzinfo, z. B. „1 Verweis“ oder „nie an“ (warn).
- **Unten:** „Story & Einstellungen“. Das umfasst Beschreibung, Sprache, Startraum, Intro und Siegtext – heute der Tab „Story“.
- **Hervorhebung:** Die aktuelle Auswahl ist gelb (`brand-tint` als Hintergrund, Text `brand`). Was auf die Auswahl verweist, bekommt `escape-tint`.
- **Interaktion:** Auswahl per Klick. Raum-Zeilen klappen mit dem Chevron auf und zu. Kontextmenü (Rechtsklick / langes Drücken): Umbenennen, Duplizieren, Löschen, bei Räumen „Als Start festlegen“.
- **Reihenfolge der Räume** per Ziehen (nice to have).

### 4.3 Bühne (`EscStage` + `EscRoomArt`)

- **Kopf der Bühne:** Raumname, „Start“-Badge, dann der Umschalter **Flächen | Raumbild** (`role="radiogroup"`, legt fest, was Ziehen bearbeitet) und „Ab hier testen“.
- **Bild:** 16:9 mit Radius 14. Darüber liegen die Flächen als absolut positionierte Elemente in Prozent der Bildgröße.
- **Darunter:**
  - eine Hinweiszeile zur Bedienung, je nach Modus;
  - eine Chip-Zeile mit allen Flächen bzw. allen Gegenständen (Gegenstände in Ebenen-Reihenfolge „hinten → vorn“). Chips sind die zugängliche Alternative zu übereinanderliegenden Flächen;
  - ein Chip „+ Fläche“ am Ende.

**Modus Flächen:**

- **Zustände einer Fläche** (siehe `9-muster-zustaende.png`):
  - normal: 1,5 px gestrichelt weiß;
  - ausgewählt: 2 px durchgehend `--kk-select`, Füllung 14 %, vier Eckgriffe 12 px;
  - Problem: 2 px gestrichelt `--kk-warn` und ein „!“-Badge oben rechts;
  - verweist auf Auswahl: 2 px `--kk-type-escape`, Füllung 18 %;
  - Bedingung nicht erfüllt: gepunktet, 45 % Deckkraft.
- **Label-Pille** oben links in jeder Fläche (11 px). Bei Auswahl ist sie gelb mit dunklem Text.
- **Pointer:**
  - auf freier Stelle ziehen = neue Fläche;
  - Fläche ziehen = verschieben;
  - Eckgriff ziehen = Größe ändern;
  - Klick = auswählen;
  - Klick auf freie Stelle = Auswahl aufheben, das Panel zeigt dann die Raum-Eigenschaften.
  - Pointer Events mit `setPointerCapture`. Unter 4 px Bewegung zählt es als Klick.
  - Bei Touch werden die Eckgriffe als Trefferfläche auf 44 px vergrößert, sichtbar bleiben sie 12 px.
- **Tastatur:** siehe Abschnitt 8.

**Modus Raumbild** (nur bei Bildquelle „Baukasten“):

- Flächen werden ausgeblendet. Gegenstände zeigen einen dünnen gestrichelten Rahmen.
- **Ausgewählter Gegenstand:**
  - gelber Rahmen;
  - links und rechts runde Zieh-Griffe (28 px, ‹ ›), denn verschoben wird nur horizontal;
  - darüber eine **schwebende Werkzeugleiste**: Spiegeln · Nach hinten · Nach vorn | **Tippfläche darauf** · Entfernen.
- **„Tippfläche darauf“ (neu):** Legt eine Fläche genau über die Umrisse des Gegenstands, benennt sie wie den Gegenstand, wechselt in den Modus Flächen und wählt die neue Fläche aus.
- **Ist die Bildquelle Vorlage oder Foto,** ist der Umschalter deaktiviert. Tooltip: „Nur beim Baukasten“.

### 4.4 Eigenschaften-Panel – Varianten

Jede Variante hat einen Kopf: Brotkrumen klein (z. B. „Arbeitszimmer › Fläche“), Titel in Display 22 px, rechts Icon-Aktionen (Duplizieren, Löschen in Gefahr-Optik). Darunter Karten (`surface`, Radius 16).

**Fläche** (`1-flaeche-bearbeiten.png`):

1. **Name**, mit dem Hinweis „Für Screenreader und als Tooltip beim Spielen.“
2. **Wenn angetippt** – eine Effekt-Kette (Abschnitt 6). Folgeeffekte des Ziels werden nur gelesen angezeigt. Beispiel: „Bei richtigem Code: Schalter **Truhe offen** an“, mit dem Link „Schloss öffnen“.
3. **Sichtbar** – Segment *Immer | Nur wenn …*, dann ein Satz aus Chips: „Schalter [Truhe offen ▾] [ist aus ▾]“. Dazu der Knopf **„Gegenstück ‚wenn an‘ anlegen“** (neu). Er dupliziert die Fläche mit umgekehrter Bedingung und leerer Aktion.
4. **Position & Größe** – aufklappbar (`<details>`), mit vier Feldern in Prozent (X, Y, Breite, Höhe). Neu; das ist die Alternative für Tastatur und Screenreader.

**Raumbild** (`2-raumbild-baukasten.png`):

- **Segment Bildquelle:** Vorlage | Eigenes Foto | Baukasten.
- **Bei Baukasten Reiter:** Wände · Boden & Decke · Gegenstände (mit „5/16“).
  - **Wände:**
    - Rückwand: Variante als Vorschaukacheln plus 14 Farben;
    - Linke und rechte Wand: Keine / Varianten.
  - **Boden & Decke:** analog zu den Wänden.
  - **Gegenstände:**
    - Karte des ausgewählten Gegenstands: Farbe (7 × 2 Raster, Kreise mit gelbem Ring bei Auswahl), Regler „Position an der Rückwand“ (in %), Spiegeln, Nach hinten, Nach vorn, „Tippfläche darauf“, Entfernen;
    - darunter der **Katalog** im 4er-Raster mit Kacheln 72 px. Antippen fügt in der Bildmitte ein, Ziehen aufs Bild setzt direkt an die Stelle. Zähler „noch N frei“.
- **Bei Vorlage:** 4 Vorschaukacheln.
- **Bei Foto:** Hochladen, Hinweis „wird mittig auf 16:9 zugeschnitten“, Vorschau mit Zuschnitt-Rahmen.

**Schloss** (`3-schloss-verweise.png`):

- **Felder:**
  - Name;
  - Frage über dem Code-Feld (optional);
  - Code in Display-Schrift mit großer Laufweite. Hinweis: „Leerzeichen sowie Groß- und Kleinschreibung zählen nicht.“
- **Hinweis-Karte „Woher kennen Spieler den Code?“** (neu, in Warn-Optik):
  - Wann sie erscheint: Der normalisierte Code kommt in keinem Ansichtstext und keinem Rätsel-Ergebnis vor.
  - Aktionen: „Ansicht mit Code anlegen“ (neue Ansicht mit vorbefülltem Text) und „Ignorieren“ (pro Schloss merken).
- **Nach dem Öffnen:** eine Effekt-Kette. Darunter der Hinweis „Tippt man ein offenes Schloss erneut an, passiert dasselbe noch einmal.“
- **Verwendet in:** Liste der Flächen, die das Schloss öffnen, als Links. Ein Klick wählt die Fläche aus. Dieselben Flächen sind auf der Bühne rosa markiert.
- **Löschen:** Rückfrage, die die Anzahl der Verweise nennt.

**Ansicht** und **Rätsel** sind analog aufgebaut (nicht extra gezeichnet):

- **Ansicht:** Name, Bild (keins / eigenes / gebaut), Text. Dazu „Verwendet in“.
- **Rätsel:** Name, Herkunft („Borkat · Sokoban“), „In Bibliothek öffnen“, „Ergebnis beim Lösen“, Effekt-Kette „Nach dem Lösen“, „Verwendet in“.

**Schalter** (`4-schalter-pruefung.png`):

- Alle Schalter als Karten untereinander, darüber der Satz „Schalter gehen nur an, nie aus“ und ein Knopf „+ Schalter“.
- **Jede Karte enthält:**
  - Name (Eingabe);
  - Löschen;
  - **Geht an durch:** Chips der Quellen;
  - **Abgefragt in:** Chips der Flächen mit „wenn an/aus“.
- **Schalter ohne Quelle:** Karte mit Warn-Rahmen, Text „nichts – bleibt immer aus“ und Knopf „Wo soll er angehen? …“. Der Knopf öffnet eine Auswahl von Flächen, Schlössern und Rätseln und hängt dort den Effekt an.

**Raum** (nichts ausgewählt): Name, Bildquelle (Kurzform, Link zu Raumbild), Text beim Betreten, gestaffelte Hinweise, „Als Start festlegen“ bzw. Start-Badge, „Ab hier testen“.

**Story & Einstellungen:** Beschreibung, Sprache des Rätsels, Startraum, Einleitung („wird vor dem ersten Raum mit ‚Los geht’s‘ gezeigt“), Siegtext.

## 5. Handy-Modus im Detail (`6–8`)

- **Zeile über der Bühne:** links ein Knopf **[≡ Raumname]**, der die Struktur öffnet, rechts der Umschalter Flächen | Raumbild.
- **Bühne** in voller Breite (ca. 366 × 206). Zwei Finger zoomen und verschieben das Bild. Darunter die Chip-Zeile, horizontal scrollbar.
- **Nichts ausgewählt:** Unten steht eine schmale Leiste mit **„+ Fläche“** (primär) und **„Raum“** (öffnet die Raum-Eigenschaften als Fenster).
- **Fläche ausgewählt:** Ein Fenster kommt von unten (Radius 24, Griff). Es zeigt Titel, Mehr-Menü (…) und Haken (Auswahl aufheben) sowie zwei Zeilen „Wenn angetippt …“ und „Sichtbar …“. Jede Zeile öffnet ihren Editor als Unterseite im Fenster. Nach oben ziehen zeigt das ganze Panel.
- **Struktur:** Panel von links, 332 px breit, über der abgedunkelten Bühne. Mit ✕ schließen oder außerhalb tippen. Eine Auswahl darin schließt das Panel und wählt das Objekt aus.
- **Raumbild:** Das Fenster reicht bis unter die Bühne. Oben stehen die Reiter (Wände · Boden/Decke · Dinge) und ein Haken zum Schließen. Die Bühne bleibt darüber sichtbar, jede Änderung ist sofort im Bild zu sehen.
- **Prüfung:** Der Status-Knopf öffnet die Prüfung als Fenster in voller Höhe.

## 6. Effekt-Kette

- **Darstellung:** Jeder Effekt ist eine Zeile mit Icon-Kachel (32 px, Effekt-Farbe auf Tint), kleinem Label (Typ), dem Ziel als Chip mit ▾ (Ziel ändern) und ✕ (entfernen).
- **Reihenfolge:** per Ziehen am Griff bzw. mit Alt+↑/↓.
- **Effekt-Typen:**

| Typ | Farbe | Hinweis |
|---|---|---|
| Rätsel öffnen | Violett (`--kk-type-quiz`) | Kopie aus der Bibliothek |
| Schloss öffnen | Koralle (`--kk-type-rushhour`) | |
| Ansicht zeigen | Türkis (`--kk-type-laser`) | Bild und/oder Text |
| Schalter einschalten | Grün (`--kk-ok`) | |
| Raum wechseln | Blau (#8FB4FF) | **beendet** die Kette |
| Sieg | Gelb (`--kk-brand`) | **beendet** die Kette |

- **„Effekt hinzufügen“** (gestrichelter Knopf) öffnet ein Menü. Es bietet nur Erlaubtes an: Nach Raumwechsel oder Sieg erscheint der Knopf nicht mehr. Bereits gesetzte Schalter werden ausgegraut. Ganz oben im Menü steht der Eintrag „Neu …“ (z. B. „Neues Schloss …“), der das Objekt anlegt und verknüpft.
- **Folgeeffekte** eines Ziels (Schloss, Rätsel) erscheinen unter der Zeile nur gelesen, mit einem Link zum Ziel.

## 7. Prüfung

**Status-Knopf in der Kopfzeile:**

| Zustand | Optik | Bedingung |
|---|---|---|
| **N Probleme** | warn: Rahmen 45 %, Tint 10 %, Punkt „!“ | Es gibt Fehler (Entwurf unvollständig oder Sieg unerreichbar) |
| **Spielbar · noch nicht gewonnen** | gelb, Punkt „▶“ | Keine Fehler, aber noch kein eigener Sieg vom Start. Probespielen wird primär |
| **Verifiziert** | grün, Punkt „✓“ | Eigener Sieg vom Start. Teilen wird primär. Jede Änderung setzt zurück auf „Spielbar“ |

**Prüf-Panel** (Popover am Desktop, ca. 440 px; Fenster am Handy):

- **Stufen:** 1 Vollständig · 2 Lösbar · 3 Selbst gewonnen · 4 Teilen. Dargestellt als vier Balken, die aktuelle Stufe farbig.
- **„Muss behoben werden · N“:**
  - Jede Zeile hat „!“-Badge, Titel in Klartext, Unterzeile mit Ort und Grund und einen Knopf **Zeigen**.
  - **Zeigen** wählt das Objekt aus, schaltet in den passenden Raum bzw. Modus und lässt die Fläche auf der Bühne kurz aufblinken.
  - Fehler aus der Erreichbarkeitsprüfung nennen die Ursache, z. B.: „Die Tür erscheint erst mit ‚Tür offen‘ – aber nichts schaltet diesen Schalter ein. Raum ‚Flur‘ bleibt dadurch unerreichbar.“
- **„Hinweise · N“:** Leise Optik, sie blockieren nicht. Beispiele: fehlender Raumtext, Code ohne Herkunft, Raum ohne Hinweise.
- **Fuß:** „Probespielen“ (bei Fehlern: „Trotzdem probespielen“) und der Satz „Erst ein eigener Sieg vom Start schaltet ‚Teilen‘ frei. Jede Änderung setzt das zurück.“
- **Live-Status:** Probleme werden bei jeder Änderung neu berechnet (debounced, ca. 300 ms). Der Status-Knopf hat `aria-live="polite"` für die Anzahl.

## 8. Tastatur & Barrierefreiheit

| Taste | Wirkung (Fokus auf der Bühne) |
|---|---|
| Tab / ⇧Tab | nächste / vorige Fläche bzw. Gegenstand |
| ← → ↑ ↓ | verschieben (1 %) · mit ⇧ Größe ändern · mit Alt feine Schritte (0,25 %) |
| N | neue Fläche in der Bildmitte |
| Strg+D | duplizieren |
| Entf / Rücktaste | löschen (mit Rückfrage, wenn etwas darauf verweist) |
| Strg+Z / Strg+⇧+Z | rückgängig / wiederholen |
| Esc | Auswahl aufheben → Raum-Eigenschaften; schließt auch Popover und Fenster |

- **Flächen** sind fokussierbare Elemente (`role="button"` reicht hier nicht, besser `<button>` mit `aria-label="Fläche Truhe, öffnet Schloss Truhe"`). Die Änderung von Position und Größe wird über eine `aria-live`-Region angesagt („Truhe: x 72 %, y 65 %“).
- **Segmente:** `radiogroup`/`radio` bzw. `tablist`/`tab`. Fenster und Popover: `role="dialog"` mit Fokusfalle und Rückgabe des Fokus.
- **Tippziele** mindestens 44 px auf Touch. Am Desktop sind 32–40 px für Icon-Knöpfe in der Struktur in Ordnung.
- **Farbe nie allein:** Probleme haben immer „!“ und Text, Verweise einen Text im Panel.

## 9. Umsetzung (Hinweise für lit-html)

- **Komponenten**, je eine Render-Funktion bzw. Datei:
  - `topbar(state)`
  - `outline(state)`
  - `stage(state)` mit `roomArt(room, mode, sel)` als SVG
  - `chipRow(...)`
  - `inspector(state)`, verzweigt nach `sel.kind`: area, room, picture, lock, view, puzzle, switches, story
  - `effectChain(effects, ctx)`
  - `checkPanel(issues, status)`
  - `sheet(...)`, `drawer(...)`
- **Zustand des Editors:** `{ roomId, mode: 'areas'|'picture', sel: {kind, id} | null, panelOpen, checkOpen, history: {past, future} }`. Die Auswahl ist die einzige Quelle für Hervorhebungen in Struktur, Bühne und Panel.
- **Verweise:** einen Index `refs[targetId] = [{kind, id, roomId}]` bei jeder Änderung neu bauen. Ihn nutzen „Verwendet in“, „Geht an durch / Abgefragt in“, die rosa Markierung und die Rückfragen beim Löschen.
- **Rückgängig:** Snapshot-Stapel des Raum-Dokuments (z. B. 100 Schritte). Ziehvorgänge als **ein** Schritt beim Loslassen speichern.
- **Responsiv:** über Container- bzw. Media-Queries an den Breakpoints aus Abschnitt 3. Dieselben Komponenten werden umgehängt: Struktur → Panel von links, Panel → Fenster von unten.
- **SVG-Raumbild:** wie bisher im Code. Die Overlays (Flächen, Griffe, Werkzeugleiste) liegen als HTML über dem SVG, in Prozent. So bleiben sie scharf und fokussierbar.
- **i18n:** Alle Texte in dieser Spec sind die deutschen Vorlagen. Die englischen Gegenstücke gehören in dieselben Schlüssel.

## 10. Neu gegenüber heute

Diese Punkte sind neu. Jeder ist einzeln umsetzbar, Priorität vorgeschlagen:

1. Rückgängig / Wiederholen (hoch)
2. Struktur-Baum statt Tabs, mit Problem-Markierungen (hoch)
3. Verweise in beide Richtungen und rosa Markierung auf der Bühne (hoch)
4. Prüf-Status in der Kopfzeile mit Panel und „Zeigen“ (hoch)
5. „Tippfläche darauf“ (mittel)
6. „Gegenstück ‚wenn an‘ anlegen“ (mittel)
7. Hinweis „Woher kennen Spieler den Code?“ (mittel)
8. Positionsfelder in Prozent (mittel, Barrierefreiheit)
9. Tastenkürzel N, Strg+D, Tab-Navigation (mittel)
10. „Vorschau mit Schaltern“: Schalter probeweise schalten, um zu sehen, welche Flächen sichtbar sind (niedrig, nur im Muster-Blatt erwähnt)
