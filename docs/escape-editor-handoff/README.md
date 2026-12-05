# Knobelkiste – Übergabe: Escape-Raum-Editor (UX/UI)

Dieses Paket beschreibt die Überarbeitung des Escape-Raum-Editors. Spiellogik, Datenmodell und Prüf-Algorithmus bleiben, wie sie sind. Neu sind Aufbau, Bedienung und Darstellung.

Es setzt das frühere Paket **`knobelkiste-design-handoff`** voraus. Dessen `tokens.css` und `DESIGN_SPEC.md` gelten weiter.

## Inhalt

| Datei | Zweck |
|---|---|
| `ESCAPE_EDITOR_SPEC.md` | **Zuerst lesen.** Leitideen, Layout, alle Bereiche, Effekt-Kette, Prüfung, Tastatur, Umsetzungshinweise, Liste der neuen Funktionen |
| `tokens-escape.css` | Ergänzende CSS-Variablen: Escape-Typfarbe, Warnfarbe, Auswahl, Effektfarben, Maße. Für „System“ dieselben hellen Werte wie bei `[data-theme="light"]` übernehmen, wie in `tokens.css` |
| `screenshots/` | Referenzbilder der Entwürfe, siehe unten |
| `design-source/*.dc.html` | Die Entwurfsquellen aus dem Design-Canvas. **Nicht lauffähig** und kein Code zum Kopieren. Das HTML mit Inline-Styles ist die genaue Referenz für Maße, Abstände, Farben und Texte. `{{…}}`, `<sc-for>`, `<sc-if>` und `<dc-import>` sind Platzhalter des Entwurfsformats |

### Screenshots

| Datei | Inhalt |
|---|---|
| `1-flaeche-bearbeiten.png` | Desktop: Fläche „Truhe“ ausgewählt, Panel mit Name, Effekt-Kette, Sichtbarkeit, Position |
| `2-raumbild-baukasten.png` | Desktop: Modus Raumbild, Gegenstand ausgewählt mit Griffen und schwebender Werkzeugleiste, Baukasten-Panel |
| `3-schloss-verweise.png` | Desktop: Schloss ausgewählt, verweisende Fläche rosa markiert, Hinweis „Woher kennen Spieler den Code?“ |
| `4-schalter-pruefung.png` | Desktop: Schalter-Übersicht mit „Geht an durch / Abgefragt in“, Prüf-Panel geöffnet |
| `5-tablet.png` | Tablet quer: Symbolleiste links, Panel rechts mit Reitern |
| `6-handy-buehne.png` | Handy: Bühne, Fläche ausgewählt, Fenster von unten |
| `7-handy-struktur.png` | Handy: Struktur als Panel von links |
| `8-handy-raumbild.png` | Handy: Baukasten-Fenster, Reiter „Wände“ |
| `9-muster-zustaende.png` | Effekt-Typen, Zustände von Flächen, Prüf-Status, Tastenkürzel |

In den Screenshots fehlen die Webfonts Inter und Space Grotesk, es ist eine Ersatzschrift zu sehen. Im Desktop-Screenshot 2 ist der Katalog unten abgeschnitten.

## So nutzt du es mit Claude Code

1. Lege den Ordner ins Repo, z. B. unter `docs/escape-editor-handoff/`. Daneben sollte der Ordner `docs/design-handoff/` aus dem ersten Paket liegen.
2. Starte Claude Code im Repo und gib ihm etwa diesen Auftrag:

> Lies `docs/escape-editor-handoff/README.md` und `ESCAPE_EDITOR_SPEC.md` und sieh dir die Screenshots in `docs/escape-editor-handoff/screenshots/` an. Für Maße und Texte darfst du in `design-source/` nachschlagen.
> Überarbeite den Escape-Raum-Editor gemäß der Spec. Rahmen: lit-html, eigenes CSS, keine UI-Bibliotheken, SVG im Code, Deutsch und Englisch, hell und dunkel, Pointer Events, Tippziele mindestens 44 px, alles per Tastatur und Screenreader bedienbar.
> **Spiellogik, Datenformat und Prüf-Algorithmus bleiben unverändert.** Vorhandene Entwürfe müssen weiter laden.
> Geh in dieser Reihenfolge vor und mach nach jedem Schritt einen eigenen Commit:
> 1. `tokens-escape.css` einbinden; Editor-Zustand mit einer einzigen Auswahl (`sel`) und Verweis-Index (Spec Abschnitt 9).
> 2. Desktop-Layout: Kopfzeile, Struktur-Baum, Bühne mit Chip-Zeile, Eigenschaften-Panel. Die alten Tabs entfallen.
> 3. Panel-Varianten: Fläche (mit Effekt-Kette und Sichtbarkeit), Raum, Story, Schloss, Ansicht, Rätsel, Schalter.
> 4. Bühne: Zustände der Flächen, Modus Raumbild mit Griffen und schwebender Werkzeugleiste, Tastatursteuerung.
> 5. Prüf-Status und Prüf-Panel mit „Zeigen“.
> 6. Tablet- und Handy-Modus (Symbolleiste, Panel von links, Fenster von unten).
> 7. Erst danach die neuen Funktionen aus Spec Abschnitt 10, in der dort genannten Priorität. Frag mich vorher, welche davon ich wirklich will.
>
> Schau dir zuerst den bestehenden Editor-Code an und schlag mir einen kurzen Plan vor, bevor du umbaust. Vergleiche nach jedem Schritt mit dem passenden Screenshot.

## Hinweise

- **Beispielinhalte** wie „Das Arbeitszimmer“, „Truhe“, „Flur“, „Borkat“ und Code „123“ sind Platzhalter.
- **Baukasten-Zeichnungen:** Das Raumbild in den Entwürfen ist eine vereinfachte Zeichnung. Es gelten die bestehenden Baukasten-Zeichnungen und IDs.
- **Original:** Der bearbeitbare Entwurf liegt im Design-Canvas „Knobelkiste – UI Design“, Seite „Escape-Editor“.
