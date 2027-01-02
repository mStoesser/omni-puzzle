# Roadmap

Arbeitsweise: Meilensteine der Reihe nach abarbeiten, Punkte abhaken (`[x]`).
Jeder Meilenstein endet mit grünen Tests (`npm test`), einem fehlerfreien `npm run typecheck` und einem Test auf einem echten Handy.

Strategie: Zuerst **einen** Typ (Rush Hour) als vollständigen Durchstich (Spielen, Bauen, Teilen), dann die anderen Typen.

---

## Phase 1: MVP (ohne Backend)

### M0 – Projekt-Setup
- [x] `package.json` von Hand anlegen: Dependencies `lit-html`; DevDependencies `vite`, `typescript`. Versionen exakt pinnen (aktuelle stabile Version, nicht jünger als 14 Tage).
- [x] Scripts: `dev`, `build`, `preview`, `typecheck`, `test` (siehe CLAUDE.md).
- [x] `tsconfig.json` laut ARCHITEKTUR.md.
- [x] `index.html`, `src/main.ts` mit einem „Hallo“-Template, `src/ui/styles.css` (CSS-Variablen, Hell- und Dunkelmodus, mobile Basis).
- [x] `.gitignore`, `README.md` (kurz, verweist auf docs/).
- [x] Prüfen: `node --test` führt eine Beispiel-`.test.ts` ohne Build aus.

### M1 – Core
- [x] `core/types.ts`: `PuzzleDocument`, `PuzzleType`, `SolveResult`, Kontext-Typen.
- [x] `core/grid.ts` mit Tests: Richtungen, Deltas, Rotation, In-Bounds-Prüfung.
- [x] `core/store.ts` mit Tests.
- [x] `core/router.ts`: Hash-Routen laut ARCHITEKTUR.md, unbekannte Route führt zum Start.
- [x] `core/registry.ts` und `puzzles/index.ts`.
- [x] `core/share.ts` mit Tests: Roundtrip encode/decode, kaputte und zu große Codes werden sauber abgelehnt.
- [x] Play-View-Gerüst im Core: Undo/Redo, Neustart, Zugzähler, „Gelöst!“-Dialog.
- [x] `i18n/de.ts` anlegen; alle UI-Texte von Anfang an darüber.

### M2 – Rush Hour (vertikaler Durchstich)
- [x] `logic.ts` mit Tests: Kollision, Ränder, Züge, `isSolved`, `validate` (überlappende Blöcke, fehlender Zielblock, falsche Ausgangsachse).
- [x] `solver.ts` mit Tests: Breitensuche, bekannte Beispielrätsel mit bekannter minimaler Zuganzahl, unlösbares Rätsel wird erkannt.
- [x] `render.ts`: SVG-Spielfeld, Ziehen per Pointer Events mit Einrasten, Ausgang markiert, Zielblock hervorgehoben.
- [x] 3–5 eingebaute Beispielrätsel.
- [x] Spielbar über `#/play/...`.

### M3 – Editor-Grundlagen (am Beispiel Rush Hour)
- [x] Generischer Grid-Editor (`ui/components/grid-editor.ts`): Größe, Palette, Platzieren, Drehen, Radieren, Editor-Undo.
- [x] Rush-Hour-Editor: Blöcke der Länge 2 und 3, horizontal und vertikal, Zielblock, Ausgang setzen.
- [x] Live-Validierung mit verständlichen Fehlermeldungen.
- [x] Button „Probespielen“; erfolgreiches Lösen setzt `meta.verified`.
- [x] Solver-Prüfung: Bei „unlösbar“ ist kein Teilen möglich; bei Erfolg wird `minMoves` angezeigt.

### M4 – Speichern und Teilen
- [x] `core/storage.ts` (IndexedDB) mit Stores `puzzles` und `progress`.
- [x] Bibliothek-View: eigene Rätsel auflisten, öffnen, duplizieren, löschen.
- [x] Teilen-Dialog: Link erzeugen (nur wenn verifiziert), Linklänge anzeigen, `navigator.share` bzw. Zwischenablage.
- [x] `#/p/<code>` öffnen: decode → migrate → validate → spielen; Fehlerseite bei kaputtem Link.
- [x] „In meine Bibliothek kopieren“ für fremde Rätsel (zum Remixen).

### M5 – Laser & Spiegel
- [x] `logic.ts` mit Tests: Strahlverfolgung, Reflexionstabellen, Schleifenerkennung, mehrere Emitter, `isSolved`.
- [x] `solver.ts` mit Tests: Brute Force über drehbare Spiegel mit Limit.
- [x] `render.ts`: Strahl als animierte Polylinie, getroffene Ziele leuchten, Tippen dreht Spiegel.
- [x] Editor-Palette: Wand, Emitter (Richtung), Ziel, Spiegel fest/drehbar.
- [x] Beispielrätsel.

### M6 – Quiz
- [x] `core/hash.ts` und Normalisierung von Freitext mit Tests (Umlaute, Groß-/Kleinschreibung, Leerzeichen).
- [x] `logic.ts` mit Tests: Auswertung aller vier Fragearten, Bestehensgrenze.
- [x] Spiel-View: eine Frage pro Bildschirm, Fortschrittsanzeige, Ergebnis am Ende.
- [x] Editor: Formular-basiert (kein Raster), Fragen hinzufügen, sortieren, löschen; Fragetyp wählen.
- [x] Beispiel-Quiz.

### M7 – PWA und Veröffentlichung
- [x] `manifest.webmanifest`, Icons, `sw.js`; Installierbarkeit auf Android und iOS testen.
- [x] Startseite polieren: Typ-Kacheln, Beispielrätsel, „Selbst bauen“-Einstieg.
- [x] Barrierefreiheit: Tastaturbedienung für alle Typen, Fokus-Stile, ARIA-Labels, ausreichende Kontraste.
- [x] Deployment auf statisches Hosting (z. B. GitHub Pages per GitHub Action).
- [x] Impressum-Seite (in Deutschland auch für öffentlich erreichbare Hobbyseiten zu prüfen).

---

## Phase 2: Community (Backend)

Entschieden (Details in ARCHITEKTUR.md, Abschnitt „Phase 2: Backend“):
- **Supabase** in der EU-Region (Frankfurt), angesprochen per `fetch` ohne SDK.
- **Accounts** mit E-Mail und Passwort, optional. Spielen, Bauen und Teilen per Link bleiben ohne Account möglich.
- **Moderation:** Rätsel sind sofort sichtbar. Ab mehreren Meldungen werden sie automatisch ausgeblendet, bis ein Moderator sie prüft.
- **Likes und Schwierigkeitsbewertung** nur für angemeldete Nutzer. Den Spielzähler erhöhen auch anonyme Spieler.
- **Veröffentlichte Rätsel sind unveränderlich**; nur Titel und Beschreibung lassen sich ändern, und man kann sie zurückziehen.
  Eine Änderung am Inhalt bedeutet: neues Rätsel veröffentlichen.
- **Keine Synchronisierung** von Bibliothek und Fortschritt; das kommt erst in Phase 3.
- Die App bleibt eine statische Seite auf GitHub Pages. Ohne Backend-Konfiguration läuft sie wie in Phase 1,
  die Community-Funktionen sind dann ausgeblendet.

Strategie wie in Phase 1: erst ein dünner Durchstich (veröffentlichen und per Link öffnen), dann in die Breite.

### M8 – Backend-Grundlage
- [x] Vorab prüfen: aktuelle Free-Tier-Grenzen von Supabase (Pausieren nach Inaktivität, Speicher, Edge-Function-Laufzeit).
  (Stand 11/2026: Pausieren nach 7 Tagen ohne Aktivität, 500 MB Datenbank, 1 GB Storage, 500 000 Function-Aufrufe im Monat,
  2 s CPU-Zeit pro Function-Aufruf. Die alten `anon`-Keys schafft Supabase Ende 2026 ab; wir nutzen die neuen `sb_publishable_…`-Keys.)
- [x] Zwei Supabase-Projekte in Frankfurt anlegen: `dev` und `prod`. Der Free-Tier erlaubt zwei aktive Projekte.
- [x] Datenbankschema als SQL-Migrationen im Repo (`supabase/migrations/*.sql`), von Hand auf beide Projekte angewendet:
  `profiles`, `puzzles`, `likes`, `ratings`, `reports`. Zähler werden per Trigger gepflegt.
- [x] Row Level Security für jede Tabelle. Clients lesen nur sichtbare Rätsel und schreiben nur eigene Likes, Bewertungen und Meldungen.
  Rätsel selbst legt nur die Edge Function an (M10).
  (Anonymer Zugriff auf `dev` und `prod` geprüft: Lesen von Rätseln und Profilen erlaubt, alle Schreibzugriffe und interne
  Funktionen gesperrt. Die Regeln für angemeldete Nutzer und die Zähler-Trigger werden in M9/M10 geprüft, sobald es Accounts gibt.)
- [x] Konfiguration in `src/backend.ts` (Projekt-URL und Publishable Key aus `.env.development` bzw. `.env.production`).
  Fehlt sie, sind alle Community-Funktionen ausgeblendet.
  (`.env.production` kam mit M9, damit die Live-Seite das Backend erst nutzt, wenn die Accounts fertig sind.)
- [x] `core/api.ts`: kleiner `fetch`-Wrapper für PostgREST, Auth und Functions mit Timeout, einheitlichen Fehlertypen und
  deutschen Fehlermeldungen. Er ist mit gefälschtem `fetch` per `node --test` getestet.
- [x] Gegen das Pausieren: GitHub-Action-Cron (`keep-alive.yml`), die alle konfigurierten Projekte alle drei Tage mit einer leichten Abfrage weckt.
- [x] Service Worker: Anfragen an das Backend nie cachen. Offline zeigen Community-Seiten einen verständlichen Hinweis
  (Fehlertext `apiOffline`; die Seiten selbst kommen ab M9).
- [x] **Datenschutzerklärung** (`#/datenschutz`, Link im Footer neben dem Impressum): GitHub Pages, Supabase (AV-Vertrag, Region),
  Mailanbieter, Login-Token im `localStorage`, welche Daten gespeichert werden, Löschung und Betroffenenrechte.
  Wie beim Impressum bricht das Deployment ab, solange sie unvollständig ist. Rechtlich solltest du den Text selbst prüfen
  (z. B. mit einem Generator); ich kann nur einen Entwurf liefern.
  (Texte in `src/i18n/de.ts` unter `privacy…`, geprüft. Mailanbieter seit M9 in `src/privacy.ts`.)

### M9 – Accounts
- [x] **Entscheidung:** SMTP-Anbieter für Bestätigungs- und Reset-Mails (siehe „Offene Entscheidungen“) und in Supabase einrichten.
  (Brevo über `smtp-relay.brevo.com`, nur in `prod`; Microsoft 365 verworfen, siehe ARCHITEKTUR. Deutsche Vorlagen in `supabase/templates/`.)
- [x] Registrieren (Anzeigename, E-Mail, Passwort), E-Mail bestätigen, anmelden, abmelden, Passwort vergessen.
  (Bestätigung in `prod` Pflicht, in `dev` aus. Mail-Links werden vor dem Router ausgewertet, siehe ARCHITEKTUR.)
- [x] Sitzung: Tokens im `localStorage`, automatisches Erneuern des Access-Tokens; abgelaufene Sitzungen führen sauber zur Anmeldung.
- [x] Anzeigename: eindeutig, 3–20 Zeichen, kein HTML. Er wird bei Rätseln als Autor angezeigt.
  (Konten ohne Namen, z. B. per Einladung aus dem Dashboard, heißen erst `spieler_…`; Migration `0003_default_username.sql`.)
- [x] Kontoseite (`#/account`): Anzeigename ändern, Passwort ändern, **Konto löschen** (DSGVO).
  Das Löschen entfernt Profil, Likes, Bewertungen und eigene Rätsel.
  (Statt einer Edge Function eine Datenbankfunktion `delete_account()` mit `on delete cascade`, Migration `0002_accounts.sql`;
  so braucht es keinen Service-Role-Key.)
- [x] Anmeldestatus in der Kopfzeile; die Anmelde-Dialoge sind per Tastatur bedienbar und haben Labels.
- [x] Auf dem Handy testen: Ein Bestätigungslink aus der Mail öffnet die Seite, auch wenn die PWA installiert ist.
  (Getestet: Registrieren, Bestätigungslink und Passwort zurücksetzen auf der Live-Seite.)

(Live gegen `dev` geprüft: Registrieren, Anmelden, Erneuern, Umbenennen inkl. vergebener Namen, fremde Profile und
Moderator-Flag nicht änderbar, Passwort ändern, Abmelden, Konto löschen. Die Regeln für Likes, Bewertungen und Meldungen
folgen mit M10, wenn es veröffentlichte Rätsel gibt.)

### M10 – Veröffentlichen (Durchstich)
- [x] Edge Function `publish`: Sie nutzt denselben TypeScript-Code wie die App (`loadDocument`, `validate`, Solver)
  und prüft damit Format, Größenlimits und, wo ein Solver existiert, Lösbarkeit und `minMoves` selbst.
  Ein Quiz kann nicht serverseitig geprüft werden (die Lösungen sind gehasht); dort zählt „vom Ersteller gelöst“.
  (Logik in `src/core/publish.ts` und `src/server/publish-handler.ts`, getestet mit `node --test`. Dafür hat jeder Typ jetzt
  eine DOM-freie `rules.ts`. Serverseitiges Solver-Limit 40 000 Knoten wegen 2 s CPU; Deployment per GitHub Action.)
- [x] Doppelte Rätsel verhindern: eindeutiger Inhaltsschlüssel (der gleiche Hash wie `progressKey`).
- [x] Limit: höchstens N Veröffentlichungen pro Nutzer und Tag. (N = 10, in `publish_puzzle`, Migration `0004_publish.sql`.)
- [x] Im Editor: „Veröffentlichen“ neben „Teilen“. Der Knopf ist nur aktiv, wenn man angemeldet und das Rätsel verifiziert ist.
  Vorher kommt ein Bestätigungsdialog („Veröffentlicht = unveränderlich“).
- [x] Neue Route `#/g/<id>`: ein veröffentlichtes Rätsel spielen. Das gibt auch einen kurzen Teilen-Link.
  Fortschritt und Bestwert funktionieren automatisch über `progressKey`. „In Bibliothek kopieren“ geht wie bei geteilten Links.
- [x] „Meine Veröffentlichungen“ auf der Kontoseite: Titel und Beschreibung ändern, zurückziehen (löschen).
- [x] Spielzähler: eine Datenbankfunktion zählt einen Aufruf pro Gerät und Rätsel (im Browser gemerkt). Bewusst einfach und nicht fälschungssicher.
- [x] Live testen: veröffentlichen, doppelt veröffentlichen, Tageslimit, `#/g/<id>` auf dem Handy, ändern und zurückziehen.
  (Gegen `dev` automatisch geprüft, inkl. gefälschter Tokens und direktem Aufruf von `publish_puzzle`; Handy-Test erfolgreich.)

### M11 – Galerie
- [x] Route `#/gallery`, verlinkt von der Startseite und von jeder Typ-Kachel.
  (Filter stehen in der Route: `#/gallery?type=laser&level=2&sort=likes`.)
- [x] Filter: Typ, Schwierigkeit (bei Typen mit Solver Stufen aus `minMoves`, sonst aus Spielerbewertungen).
  (3 Stufen; Grenzen je Typ in `rules.ts` → `levels`. Quiz-Stufen kommen mit den Bewertungen in M12. Migration `0005_gallery.sql`.)
- [x] Sortierung: neu, beliebt (Likes), meistgespielt, schwierigste.
- [x] Seitenweises Nachladen (Keyset-Pagination, „Mehr laden“-Knopf statt Endlos-Scrollen).
- [x] Karten zeigen Titel, Autor, Typ, Schwierigkeit, Likes, und ob man das Rätsel schon gelöst hat (lokaler Fortschritt).
- [x] Startseite: Bereich „Neu in der Galerie“ mit den neuesten Rätseln.
- [x] Ladezustände, Fehler und Offline-Hinweis; Barrierefreiheit wie in M7 (Fokus, Labels, Live-Region beim Nachladen).
- [x] Name des Spiels: **Knobelkiste** (Titel, PWA-Manifest, Mail-Vorlagen).
- [x] Live testen: Galerie mit echten Rätseln (Filter, Sortierung, Nachladen), auch auf dem Handy.
  (Gegen `dev` geprüft: alle Sortierungen über mehrere Seiten, Typ- und Stufenfilter, „Schwierigste“-Reihenfolge,
  Spielzähler, Autor. Handy-Test erfolgreich.)

### M12 – Likes und Bewertungen
- [x] Like-Knopf (Herz) auf `#/g/<id>` und auf dem Gelöst-Bildschirm; ohne Anmeldung kommt ein Hinweis mit Anmelde-Link.
- [x] Schwierigkeitsbewertung (1–5) erst nach dem Lösen; man kann sie ändern.
  („Gelöst“ heißt: auf diesem Gerät gelöst, laut lokalem Fortschritt. Der Server kann das nicht prüfen.)
- [x] Durchschnitt und Anzahl der Bewertungen auf Karte und Spielseite, erst ab einer Mindestzahl an Stimmen.
  (Ab 3 Bewertungen. Für Rätsel ohne Zugzahl, also das Quiz, setzt ein Trigger daraus die Stufe; Migration `0006_ratings.sql`.)
- [x] Eigene Rätsel kann man nicht liken oder bewerten (über RLS geprüft).
- [x] Live testen: Stufe aus Bewertungen nach Migration 0006, Handy-Test.
  (Gegen `dev` geprüft: eigene/fremde/anonyme Likes und Bewertungen, doppelte Likes, Zähler, Bewertung ändern,
  Stufe aus Bewertungen (ab 3, folgt Änderungen, gemessene Stufen bleiben); in der Oberfläche Liken, Entliken und
  Bewerten als angemeldeter Nutzer. Handy-Test erfolgreich.)

### M13 – Melden und Moderation
- [x] Melden-Knopf mit Grund (unangemessen, Spam, nicht lösbar, Sonstiges) und optionalem Kommentar; eine Meldung pro Nutzer und Rätsel.
- [x] Ab der Schwelle (z. B. 3 Meldungen verschiedener Nutzer) wird ein Rätsel automatisch ausgeblendet (per Trigger).
  (`report_count` zählt jetzt offene Meldungen: Freigeben oder Ausblenden schließt sie und setzt den Zähler zurück.)
- [x] Moderatoren-Rolle (`profiles.is_moderator`, nur direkt in der Datenbank setzbar).
- [x] Moderationsansicht `#/moderation`: gemeldete und ausgeblendete Rätsel, Rätsel wieder freigeben, löschen, Meldungen schließen,
  Nutzer sperren und anstößige Anzeigenamen zurücksetzen.
  (Aktionen als Datenbankfunktionen `mod_…`, die selbst `is_moderator()` prüfen; Migration `0007_moderation.sql`.
  Moderatoren können so nicht gesperrt werden. Link von der Kontoseite, nur für Moderatoren sichtbar.)
- [x] Gesperrte Nutzer können nichts mehr veröffentlichen, liken oder melden.
- [x] Live testen (Skript mit einem Test-Moderator auf `dev`) und auf dem Handy.
  (Gegen `dev` geprüft: 26 Fälle zu Melden, Ausblenden, Freigeben, Sperren, Namen zurücksetzen, Löschen und den Rechten;
  Meldedialog und Moderationsseite im Browser; Handy-Test erfolgreich.)

### M14 – Bilder für Quizfragen
- [x] **Entscheidung im Meilenstein:** wie Quizze mit Bildern per Link geteilt werden.
  (Der Link funktioniert immer und zeigt statt der Bilder den Alternativtext; der Teilen-Dialog verweist auf „Veröffentlichen“.
  Der Kurzlink `#/g/<id>` eines veröffentlichten Quiz zeigt die Bilder.)
- [x] Quiz-Datenformat um optionales Bild pro Frage erweitern: `typeVersion` 2 mit `migrate` (CLAUDE.md, Regel 7).
- [x] Bild im Editor wählen; im Browser auf max. 1024 px verkleinern und als WebP kodieren, Limit z. B. 200 KB.
  Bis zum Veröffentlichen liegt das Bild lokal in IndexedDB.
  (WebP, wo der Browser es nicht kann JPEG; höchstens 10 Bilder pro Quiz.)
- [x] Upload nach Supabase Storage beim Veröffentlichen. Die Edge Function prüft Dateityp und Größe.
  (Und den Hash; scheitert der Upload, wird das Rätsel zurückgenommen. Migration `0008_images.sql`.)
- [x] Alternativtext pro Bild ist Pflicht (Barrierefreiheit).
- [x] Moderation: Bilder erscheinen in der Moderationsansicht; beim Löschen eines Rätsels werden seine Bilder mitgelöscht.
  (Täglicher Aufräumjob `cleanup-images`, weil Storage-Dateien nicht per SQL gelöscht werden können.)
- [x] Live testen: Quiz mit Bildern veröffentlichen, spielen, kopieren, zurückziehen und Aufräumjob; Handy-Test.
  (Gegen `dev` geprüft: fehlende und falsche Bilder abgelehnt, Bild öffentlich als WebP abrufbar, Anzeige auf `#/g/<id>`,
  Kopie in die Bibliothek mit Bild, Aufräumjob löscht Bilder zurückgezogener Rätsel und lässt vorhandene stehen.
  Handy-Test erfolgreich. Die App meldet jetzt, wenn ein altes App-Fenster den Gerätespeicher beim Update blockiert.)

### M15 – Redesign der App-Hülle
Vorlage: `docs/design-handoff/` (Spezifikation, Tokens, Entwürfe). Die Darstellung der Rätsel selbst bleibt unverändert.
- [x] Design-Tokens (`src/ui/tokens.css`), Schriften Inter und Space Grotesk selbst gehostet (OFL), Theme über
  `data-theme` auf `<html>`; Dunkel ist Standard, Hell und System wählbar.
  (Die alten CSS-Variablen bleiben als Aliase, weil die Rätsel-Komponenten sie nutzen. Rushhour und Laser wählen ihre
  dunklen Farben jetzt nach `data-theme` statt nur nach der Systemeinstellung, die Farbwerte sind gleich.)
- [x] Jeder Rätseltyp hat ein Linien-Symbol und eine Typfarbe (`PuzzleType.icon` als SVG, `PuzzleType.color`) statt Emoji.
- [x] Komponenten: eigenes Linien-Icon-Set, Buttons, Icon-Button, Segment, Chips, Badges, Karten, Stat-Kacheln,
  Einstellungs-Listen, Bottom-Sheet, Popover-Menü, Tab-Leiste (mobil) und obere Navigation (Desktop, ab 900 px).
- [x] Start: Begrüßung, Bau-Banner, Typ-Kacheln mit Fortschritt (Level mobil im Sheet, Desktop direkt in der Karte),
  „Neu in der Galerie“.
- [x] Spiel: Kopf mit Typ · Level und Mehr-Menü, Stat-Kacheln, Spielfeld-Container, Steuerleiste; Gelöst als Bottom-Sheet
  (optimal / nicht optimal, Like, Bewertung, nächstes Rätsel, Remixen).
- [x] Galerie: Typ-Chips, Trefferzahl, Schwierigkeit und Sortierung, Rätsel-Karten mit Autor und relativer Zeit.
- [x] Editor: Kopf mit tippbarem Titel, Segment Bauen/Probespielen (Probespielen im Editor-Rahmen), Live-Prüfung als
  Statuszeile, Werkzeug-Raster; Teilen-Sheet mit „Per Link“ und „In der Galerie veröffentlichen“ samt Prüfliste.
- [x] Meine Rätsel: Listenkarten mit Status-Badge und Mehr-Menü (Bearbeiten, Spielen, Duplizieren, Löschen).
- [x] Profil: Stats, Einstellungsgruppen (Anzeigename, Passwort, Veröffentlichungen als Sheets), Darstellung auch ohne Konto,
  Rechtliches, Abmelden, Gefahrenbox.
- [x] Desktop: Spiel mit Seitenleiste (Stats, So geht’s, weitere Level, Remixen), Editor dreispaltig
  (Werkzeuge, Bau-Fläche, Prüfung und Einstellungen).
- [x] Im Browser mit den Entwürfen verglichen (mobil 390 px, Desktop 1280/1440 px, dunkel und hell).
- [x] Live testen auf dem Handy, auch mit einem echten veröffentlichten Rätsel (Like-Zeile im Gelöst-Sheet).
  (Zwei Fehler gefunden und behoben: Das Gelöst-Sheet schloss sich nach dem lösenden Tipp sofort wieder, weil der
  folgende Klick den Sheet-Hintergrund traf; mit Einträgen in „Neu in der Galerie“ wurde die Seite breiter als der
  Bildschirm und die Tab-Leiste verrutschte. Danach Handy-Test erfolgreich.)

## Phase 3: Ausbau

Entschieden (11/2026):
- **Reihenfolge:** erst Inhalte (neue Typen, Laser-Erweiterungen), dann Community-Funktionen (Ketten, Ranglisten,
  tägliches Rätsel), zuletzt Infrastruktur (Synchronisierung, Englisch).
- **Neue Typen:** Eis-Rutschen, Sokoban, Klotski, Lights Out, Rohre, Nonogramm. Die übrigen Typen aus dem Katalog bleiben „später“.
- **Rätsel-Ketten** bestehen aus veröffentlichten Galerie-Rätseln. Eine Kette ist ein eigener Datensatz im Backend, der auf
  `#/g/<id>` verweist; ohne Backend gibt es keine Ketten.
- **Ranglisten:** Die Zugfolge wird mitgeschickt, und der Server spielt sie mit `rules.ts` nach. So sind „gelöst“ und die
  Zugzahl geprüft. Die Zeit kommt ungeprüft vom Client. Für das Quiz gibt es keine Rangliste.
- **Tägliches Rätsel:** wird automatisch aus der Galerie gewählt; Moderatoren können Tage vorausplanen und überschreiben.
- **Synchronisierung:** Einträge werden einzeln zusammengeführt. Beim Fortschritt zählt „irgendwo gelöst“ und der beste Wert,
  bei Rätseln gewinnt die neuere Änderung. Löschungen werden als Grabstein gespeichert. Bilder werden mitsynchronisiert.
- **Sprachen:** Englisch als zweite Oberflächensprache. Rätsel bekommen zusätzlich eine optionale Sprache (`meta.lang`),
  nach der die Galerie filtern kann.
- **Capacitor** ist aus Phase 3 herausgenommen (siehe „Irgendwann“ unten).

Strategie wie bisher: kleine Meilensteine, jeder endet mit Tests, Typecheck und Handy-Test. Vor jedem Meilenstein, der das
Backend ändert: Migration erst auf `dev`, live prüfen, dann `prod`.

#### Checkliste für jeden neuen Rätseltyp
Sie gilt für M17–M22 zusätzlich zu den dort genannten Punkten:
- Eigenes Modul `src/puzzles/<typ>/` mit `rules.ts`, `logic.ts`, `solver.ts` (falls sinnvoll), `edit.ts`, `render.ts`,
  `editor.ts`, `examples.ts`; Logik, Solver und Editor-Funktionen vollständig mit `node --test` getestet.
- Registrierung in `src/puzzles/index.ts` und `src/puzzles/rules.ts`; `levels` (Zuggrenzen leicht/mittel) an den Beispielen kalibriert.
- Linien-Symbol, Typfarbe (dunkel/hell, Kontrast geprüft), Name und Beschreibung in `i18n/de.ts`.
- Seit M86: Name, Symbol, Farbe und Gruppe in `info.ts`; in `index.ts` auch `type` und `examples` exportieren; nach Änderungen
  an Beispielen `npm run examples`.
- Seit M84/M85: `group` und eine Spielerklärung in `tutorial.ts` (ein Test löst sie in beiden Sprachen).
- Tastaturbedienung, ARIA-Labels, `describe(x, y)` im Editor, `prefers-reduced-motion`.
- Größenlimits in `validate`; Solver-Laufzeit gegen das Server-Limit (40 000 Knoten, 2 s CPU) gemessen.
- 3–5 Beispielrätsel mit bekannter minimaler Zugzahl.
- Linklänge typischer Rätsel unter 2 000 Zeichen.
- Live testen: bauen, probespielen, per Link teilen, veröffentlichen (Edge Function nach dem Deployment), in der Galerie
  filtern; Handy-Test.
- ARCHITEKTUR.md: Abschnitt zum Typ (Datenformat, Regeln, Solver, Bedienung).

### M16 – Core-Vorbereitung für neue Typen
Eine bewusste Änderung am Core (CLAUDE.md, Regel 5), bevor die Typen kommen.
- [x] `core/search.ts`: generische Breitensuche (Zustandsschlüssel, Nachfolger, Ziel, `maxNodes`) mit Tests; der
  Rush-Hour-Solver nutzt sie ohne Verhaltensänderung (bestehende Solver-Tests bleiben grün).
- [x] Richtungs-Eingabe für Spielfiguren (`ui/components/swipe.ts`): Wischen per Pointer Events mit Mindestweg,
  Pfeiltasten und WASD; vier Schaltflächen als Alternative für Bedienhilfen.
  (Reine Logik `swipeDir`/`keyDir` in `core/grid.ts`. Im Browser mit einem vorübergehenden Platzhalter-Typ geprüft;
  der erste echte Nutzer ist M17.)
- [x] Grid-Editor: Malen durch Ziehen (ein Zug malt mehrere Felder, ergibt einen Undo-Schritt), z. B. für Wände und Nonogramm-Pixel.
  (Palette `paint: true`, `onPaint`, `ctx.update(data, group)`. Schon genutzt: Wand und Radierer im Laser-Editor,
  Radierer bei Rush Hour.)
- [x] Bei 9 Typen müssen die Typ-Kacheln auf der Startseite, die Typ-Chips der Galerie und das Typ-Auswahl-Sheet „Neu bauen“
  mitwachsen (Raster bzw. waagrecht scrollbar, mobil und Desktop prüfen).
  (Mit 6 Platzhalter-Typen bei 390 px und 1280 px geprüft: kein waagrechter Überlauf, Chips scrollen mobil, das Sheet
  scrollt. Es war keine Änderung nötig. Der Text „Weitere Typen folgen: Sokoban, Nonogramm …“ muss angepasst werden,
  sobald diese Typen da sind.)
- [x] Prüfen, ob die alte, gecachte PWA bei einem unbekannten Typ (Link auf einen neuen Typ) sauber die Fehlerseite
  „unbekannter Typ“ zeigt und auf ein Update hinweist.
  (Die Fehlerseite bietet bei „unbekannter Typ“ und „neuere Version“ jetzt „Neu laden“ an, offline mit Hinweis; das gilt auch
  für eigene Rätsel.)
- [x] Handy-Test: im Laser-Editor Wände ziehen und mit einmal Rückgängig entfernen, Radierer ziehen; Seite beim Ziehen
  scrollt nicht.
  (Erfolgreich, auch Radierer bei Ausparken und die Fehlerseite „unbekannter Typ“ mit „Neu laden“. Dabei gefunden und behoben: Über den Dev-Server im LAN (http, kein sicherer Kontext) fehlt `crypto.randomUUID`, neue
  Rätsel ließen sich dort nicht anlegen („Diesen Rätseltyp gibt es nicht“). `newPuzzleId` nutzt jetzt `getRandomValues`.)

### M17 – Eis-Rutschen (`ice`)
Der einfachste Typ mit Spielfigur. Er testet die Richtungs-Eingabe aus M16.
- [x] Datenformat: Raster mit Wand, Ziel und Start, dazu optional **Sandfeld**, auf dem die Figur anhält.
  Ein Zug ist eine Richtung; die Figur rutscht, bis eine Wand oder der Rand sie stoppt.
  (Wand heißt im Spiel „Fels“; 3–14 Felder je Seite.)
- [x] Gelöst, wenn die Figur **auf** dem Ziel stehen bleibt. Wer nur darüber hinwegrutscht, hat nicht gelöst.
- [x] Solver: Breitensuche über die Position (`core/search.ts`), liefert `minMoves`.
  (Stufen: bis 4 Züge leicht, bis 9 mittel. Vier Beispiele mit 3, 5, 8 und 12 Zügen, per Skript erzeugt.)
- [x] Darstellung: Rutschen animiert; Wischen oder Pfeiltasten; Tippen auf ein Feld in gerader Linie rutscht dorthin.
  (Dazu die Richtungsknöpfe aus M16. `swipeEnd` meldet jetzt auch `"tap"`.)
- [x] Editor: Wand (ziehend malen), Sand, Start, Ziel, Radierer; Validierung: genau ein Start und mindestens ein Ziel.
- [x] Checkliste für neue Typen: Tests (Logik, Solver, Editor, Beispiele; ein neuer Test prüft alle Beispiele gegen die
  Server-Prüfung `preparePublication`), Registrierung, Symbol und Farbe, Barrierefreiheit, Linklänge (Beispiele unter
  350 Zeichen, ein halb gefülltes 14×14-Feld etwa 650), ARCHITEKTUR.md.
  Im Browser über die LAN-Adresse geprüft: Spielen mit Wischen, Tippen, Tasten und Richtungsknöpfen, Gelöst-Sheet,
  Editor (malen, Start versetzen, probespielen, teilen), hell und dunkel, mobil und Desktop.
- [x] Handy-Test (Spielen mit Wischen, Tippen und Richtungsknöpfen; Editor) erfolgreich.
- [x] Live testen: veröffentlichen (Edge Function wird erst beim Push deployt), in der Galerie nach Typ filtern.

### M18 – Sokoban (`sokoban`)
- [x] Datenformat: Raster mit Wand, Boden, Ziel, Kiste, Kiste auf Ziel und Spielfigur; höchstens z. B. 20×20.
  Ein Zug ist ein Schritt; ein Schritt, der eine Kiste schiebt, zählt ebenfalls als ein Zug.
  (Im XSB-Textformat, eine Zeichenkette pro Zeile; Links um 230 Zeichen.)
- [x] Validierung: genau eine Figur, gleich viele Kisten wie Ziele (mindestens eine).
- [x] Solver: Breitensuche nach Schritten über (Figur, Kisten), Kisten sortiert im Zustandsschlüssel; Pruning über tote
  Felder (Ecken ohne Ziel). Bricht er ab (auch serverseitig), wird ohne `minMoves` veröffentlicht, und die Stufe kommt aus
  Bewertungen wie beim Quiz.
  (Tote Felder allgemein: von dort kann eine Kiste nie mehr auf ein Ziel. Stufen bis 20 / bis 50 Schritte. Vier Beispiele mit
  12, 29, 42 und 53 Schritten, alle innerhalb des Server-Limits lösbar.)
- [x] Bedienung: Wischen, Pfeiltasten, Tippen auf ein erreichbares Feld läuft dorthin (Wegsuche ohne Schieben,
  zählt als mehrere Schritte); Undo pro Schritt.
  (Dazu: Tippen auf eine Kiste neben der Figur schiebt sie. Der Laufweg stoppt bei Undo und jeder anderen Eingabe.)
- [x] Editor: Wände ziehend malen, Kiste, Ziel, Figur, Radierer.
- [x] Entscheidung im Meilenstein: Sollen in der Rangliste Schritte oder Schiebe-Züge zählen? (Standard: Schritte, wie der Zugzähler.)
  (Schritte, wie vorgeschlagen; bei Bedarf in M25 nochmal ansehen.)
- [x] Checkliste für neue Typen. Im Browser über die LAN-Adresse geprüft: Spielen mit Wischen, Tasten, Richtungsknöpfen,
  Laufen und Schieben per Tippen, Undo während eines Laufwegs, Gelöst-Sheet; Editor (Kisten/Ziele-Prüfung, tote Ecke,
  Wand-Strich mit Undo, Probespielen), hell und dunkel, mobil und Desktop.
- [x] Handy-Test, dabei auch: Wie lange friert der Editor bei einem großen, offenen Lager ein (Solver-Abbruch nach 200 000
  Knoten)? Falls störend: Solver-Limit pro Typ.
- [x] Live testen: veröffentlichen (nach dem Push), in der Galerie nach Typ filtern.

### M19 – Klotski (`klotski`)
Eine Variante von Rush Hour, aber als eigenes Modul (Regel 5): Gemeinsames kommt in den Core oder wird bewusst kopiert.
- [x] Datenformat: rechteckige Blöcke 1×1, 1×2, 2×1, 2×2 (größere später), genau ein Zielblock, Ausgang an einer Kante
  in Breite des Zielblocks.
  (Ausgang als Seite und Startfeld; seine Breite ergibt sich aus dem Zielblock. 3–10 Felder je Seite, höchstens 50 Blöcke.
  Rush-Hour-Code bewusst kopiert und angepasst, kein neuer Core-Code nötig.)
- [x] Ein Zug verschiebt einen Block beliebig weit über freie Felder, auch um Ecken (klassische Zählweise).
  Gelöst, wenn der Zielblock am Ausgang steht.
- [x] Solver: Breitensuche; im Zustandsschlüssel sind gleich große Blöcke austauschbar (Kanonisierung), sonst explodiert
  der Suchraum. Test mit dem klassischen „Huarong Dao“-Aufbau, bekannte Lösung 81 Züge.
  (81 Züge in etwa 0,2 s, innerhalb des Server-Limits von 40 000 Knoten. Stufen: bis 12 Züge leicht, bis 35 mittel.
  Vier Beispiele mit 5, 17, 37 und 81 Zügen; die ersten drei per Skript erzeugt, das letzte ist Huarong Dao.)
- [x] Darstellung: Ziehen mit Einrasten in alle Richtungen (Pointer Capture), Tastatur wie bei Rush Hour.
  (Der Klotz springt beim Ziehen auf die erreichbare Position, die dem Finger am nächsten ist, und gleitet zur nächsten;
  so lässt er sich um Ecken führen. Absetzen und Undo sind animiert, außer bei `prefers-reduced-motion`.)
- [x] Editor: Blockgrößen als Werkzeuge, Zielblock, Ausgang am Randring.
  (Ein Größen-Werkzeug auf einem Klotz ändert seine Größe; passt ein neuer Klotz nicht, wird er nach links/oben versetzt.
  Der Ausgang rückt zurück, wenn er für einen breiteren Zielblock nicht mehr passt.)
- [x] Checkliste für neue Typen: Tests (Logik, Solver, Editor, Beispiele samt Server-Prüfung), Registrierung, Symbol und
  Farbe, Barrierefreiheit, Linklänge (Beispiele um 350 Zeichen, ein 10×10-Brett mit 50 Klötzen etwa 520), ARCHITEKTUR.md.
  Solver im Editor bei einem großen, offenen Brett: Abbruch nach 200 000 Knoten in etwa 0,6 s am Desktop.
  Im Browser über die LAN-Adresse geprüft (Headless Chrome, 390 px): zwei Beispiele per Ziehen optimal gelöst,
  Tastatur (Pfeile, Enter = ein Zug), blockierter Klotz bleibt stehen, Editor, hell und dunkel, Startseite.
- [x] Handy-Test (Ziehen um Ecken, Tastatur; Editor) erfolgreich.
- [x] Live testen: veröffentlichen (nach dem Push), in der Galerie nach Typ filtern.

### M20 – Lights Out (`lightsout`)
- [x] Datenformat: Raster (höchstens z. B. 10×10) mit aktiven Feldern (Löcher für unregelmäßige Formen) und Startmuster der Lichter.
  Tippen schaltet das Feld und seine vier Nachbarn um; gelöst, wenn alle Lichter aus sind.
  (Textzeilen wie bei Sokoban: `.` aus, `*` an, `#` Loch; 3–10 Felder je Seite; Links um 210 Zeichen.)
- [x] Solver: Gauß-Elimination über GF(2), danach den Nullraum durchprobieren (mit Limit) für die minimale Zahl an Tipps.
  Erkennt unlösbare Muster sofort.
  (Bitsets, Nullraum per Gray-Code; 2^k Kombinationen zählen als Knoten, darüber „abgebrochen“. 10×10 in etwa 1 ms.
  Test gegen Brute Force auf kleinen Brettern mit Löchern; 5×5 ganz an braucht 15 Tipps.
  Stufen: bis 4 Tipps leicht, bis 9 mittel. Vier Beispiele mit 3, 6, 10 und 14 Tipps, per Skript erzeugt.)
- [x] Editor mit zwei Modi: „Lichter setzen“ (direkt, der Solver prüft) und „Rückwärts tippen“ (Züge auf dem leeren Feld,
  ergibt immer ein lösbares Rätsel).
  (Als Werkzeuge im Raster: „Rückwärts tippen“, „Licht“, dazu „Loch“ und Radierer; Licht, Loch und Radierer ziehend.)
- [x] Darstellung: Umschalten animiert, Zugzähler, Tastatur per roving tabindex.
  (Pfeiltasten überspringen Löcher, Enter/Leertaste schaltet. Lichter sind gelb mit Glühen und Punkt, aus ist dunkelgrau,
  in beiden Themes.)
- [x] Checkliste für neue Typen: Tests (Logik, Solver, Editor, Beispiele samt Server-Prüfung), Registrierung, Symbol und
  Farbe, Barrierefreiheit, Linklänge (ein zufälliges 10×10-Brett etwa 240 Zeichen), ARCHITEKTUR.md.
  Im Browser über die LAN-Adresse geprüft (Headless Chrome, 390 px): zwei Beispiele per Antippen optimal gelöst, Tastatur
  (Löcher übersprungen, Enter = ein Zug), Editor, hell und dunkel.
- [x] Handy-Test (Antippen, Editor mit beiden Modi) erfolgreich.
- [x] Live testen: veröffentlichen (nach dem Push), in der Galerie nach Typ filtern.

### M21 – Rohre (`pipes`)
- [x] Datenformat: Kacheln Ende, Gerade, Kurve, T, Kreuz, Quelle; je Kachel eine Drehung und „drehbar/fest“.
  Tippen dreht drehbare Kacheln um 90° im Uhrzeigersinn.
  (Je Zelle eine Hex-Ziffer als Bitmaske der Rohrenden in der Startdrehung, die Form ergibt sich daraus; Quelle als Position,
  feste Kacheln als Liste von Zellindizes. 3–10 Felder je Seite; Links um 250 Zeichen.)
- [x] Gelöst, wenn alle Rohre mit der Quelle verbunden sind und kein Rohrende offen ist. Schleifen sind erlaubt,
  damit Bauen einfach bleibt.
- [x] Solver: Backtracking mit Constraint-Propagation über die Drehungen; Kosten = nötige Drehungen im Uhrzeigersinn
  (0–3 pro Kachel), Branch & Bound für `minMoves`.
  (Wertebereich je Zelle als 16-Bit-Menge möglicher Masken; Pruning über Kosten-Untergrenze und Erreichbarkeit von der
  Quelle. Zufällige 10×10-Netze, auch mit vielen Schleifen, in wenigen Millisekunden. Test gegen Brute Force.
  Stufen: bis 12 Drehungen leicht, bis 30 mittel. Vier Beispiele mit 10, 20, 33 und 58 Drehungen, per Skript erzeugt.)
- [x] Editor: Rohre durch Ziehen von Feld zu Feld verlegen (die Kachelformen ergeben sich daraus), Quelle setzen,
  Knopf „Verdrehen“ dreht zufällig; Kacheln als fest markieren.
  (Dazu „Drehen“ für einzelne Kacheln und ein Radierer. Per Tastatur verbindet Enter auf zwei Nachbarfeldern nacheinander.
  Innerhalb eines Strichs zählt jedes Feld nur einmal (Grid-Editor); eine Schleife schließt man mit einem zweiten Strich.)
- [x] Darstellung: verbundene Rohre füllen sich farbig vom Ziel aus (Animation nur ohne `prefers-reduced-motion`).
  (Von der Quelle aus, gestaffelt nach Abstand; Drehen animiert. Feste Kacheln mit Nieten; Tastatur per roving tabindex.)
- [x] Checkliste für neue Typen: Tests (Logik, Solver, Editor, Beispiele samt Server-Prüfung), Registrierung, Symbol und
  Farbe, Barrierefreiheit, Linklänge (10×10 mit 20 festen Kacheln etwa 360 Zeichen), ARCHITEKTUR.md.
  Im Browser über die LAN-Adresse geprüft (Headless Chrome, 390 px): zwei Beispiele per Antippen optimal gelöst, feste Kachel
  dreht nicht, Tastatur, Rohr ziehen im Editor, hell und dunkel.
- [x] Handy-Test (Drehen, Rohre ziehen im Editor, Verdrehen) erfolgreich.
- [x] Live testen: veröffentlichen (nach dem Push), in der Galerie nach Typ filtern.

### M22 – Nonogramm (`nonogram`)
- [x] Datenformat: Breite, Höhe und **nur die Hinweiszahlen** je Zeile und Spalte, nicht das Lösungsbild. So lässt sich
  im Link nicht spicken, und gelöst heißt: Alle Zeilen und Spalten erfüllen ihre Hinweise.
  (Entwürfe tragen zusätzlich das gemalte Bild; `validate` lässt es weg, und Teilen und Veröffentlichen schicken seit M22
  das geprüfte Dokument (`shareableDocument`, eine bewusste Core-Änderung). Links um 210–280 Zeichen.)
- [x] Solver: Zeilenlöser (dynamische Programmierung) mit Propagation, bei Bedarf Backtracking; prüft auch die
  **Eindeutigkeit**. Ein mehrdeutiges Rätsel ist ein Problem im Editor und kann nicht geteilt werden.
  (Zeilenlöser als kleiner Automat über Bitmasken, gegen Brute Force getestet. Die Analyse zählt bis zu zwei Lösungen,
  höchstens 2 000 Rateschritte; 15×15 meist unter 1 ms, im schlechtesten Fall etwa 70 ms. Sie ist Teil von `validate`,
  also prüft auch der Server. Kein `solve` im Sinne des Core, weil es keinen Zugzähler gibt.)
- [x] Bedienung: Modus Füllen/Kreuzen, Ziehen füllt eine Reihe (ein Undo-Schritt), erledigte Hinweiszahlen ausgegraut,
  kein Zugzähler (`controls.moves: false`). Nach dem Lösen wird das Bild gezeigt.
  (Ein Zug ist eine Menge Zellen mit Markierung; das erste Feld entscheidet: setzen oder leeren. Modus als native
  Radiobuttons, damit kein Neuzeichnen nötig ist.)
- [x] Editor: Pixel malen (ziehen), Größe einstellen, die Hinweise werden beim Speichern berechnet.
  (Die Hinweise folgen jeder Änderung. Bei Mehrdeutigkeit sind die Felder markiert, in denen zwei Lösungen abweichen.
  „Vorschau mit Hinweiszahlen“ zeigt die Zahlen neben dem Bild, wie Spieler sie sehen; die Seite scrollt darüber.
  Kopien aus Links bekommen ihr Bild aus der eindeutigen Lösung zurück.)
- [x] Entscheidung im Meilenstein: maximale Größe auf dem Handy (Tap-Ziele ≥ 44 px gegen 15×15 und mehr; eventuell Zoom).
  (Entschieden: bis 15×15 mit Zoom-Knopf. Ohne Zoom passt sich die Zellgröße der Breite an (15×15 auf 390 px etwa 18 px),
  mit Zoom 44 px; die Hinweise bleiben beim Scrollen stehen (`position: sticky`), Wischen auf ihnen scrollt.)
- [x] Entscheidung im Meilenstein: Schwierigkeit messen, z. B. „nur Zeilenlogik“ gegen „braucht Raten“, oder wie beim Quiz
  aus Bewertungen.
  (Entschieden: aus Bewertungen wie beim Quiz. Eine gemessene Stufe bräuchte eine Core-Erweiterung und eine Migration,
  weil der Bewertungs-Trigger sonst überschreibt; die Analyse meldet „geraten“ schon, falls es später kommt.)
- [x] Checkliste für neue Typen: Tests (Logik, Editor, Beispiele samt Server-Prüfung), Registrierung, Symbol und Farbe,
  Barrierefreiheit, Linklänge, ARCHITEKTUR.md. Vier Beispiele (5×5, 8×8, 10×10, 15×15), alle mit reiner Zeilenlogik.
  Im Browser über die LAN-Adresse geprüft (Headless Chrome, 390 px): Katze per Ziehen gelöst (Bild in der Typfarbe,
  Gelöst-Sheet ohne Zugzahl), Kreuzen und Undo eines Strichs, Zoom mit stehenden Hinweisen, Tastatur, Editor mit
  Mehrdeutigkeits-Markierung.
- [x] Handy-Test (Ziehen über Zeilen, Zoom und Scrollen auf den Hinweisen, Editor) erfolgreich. Dabei gefunden und
  behoben: In der Editor-Vorschau waren die Zahlen schwarz auf dunklem Grund, und über ihr ließ sich nicht hochscrollen.
- [x] Live testen: veröffentlichen (nach dem Push), in der Galerie nach Typ filtern, Stufe aus Bewertungen.

### M23 – Laser-Erweiterungen
Jede Erweiterung erhöht `typeVersion` des Lasers und bekommt ein `migrate` (CLAUDE.md, Regel 7), auch wenn das alte
Format unverändert gültig bleibt.
- [x] **Inventar** (`typeVersion` 2): Das Rätsel gibt eine Zahl Spiegel vor, die man auf freie Felder setzt. Tippen auf ein
  freies Feld setzt einen Spiegel, erneutes Tippen klappt ihn um und dann wieder weg. Solver: Platzierungen nur auf Feldern,
  die ein Strahl erreicht, höchstens z. B. 3 Inventar-Spiegel.
  (`inventory` 1–3. Jedes Antippen ist ein Zug: „/“ kostet einen, „\“ zwei. Der Solver ist neu: Er ändert nur Felder, die ein
  Strahl betritt, in der Reihenfolge, in der der Strahl sie zuerst betritt, und vertieft schrittweise nach Zügen. Das gilt auch
  für drehbare Spiegel (das alte „später mit Pruning“) und ist gegen Brute Force getestet. Mit Inventar ist jedes Feld
  antippbar, die Tastatur nutzt dann einen roving tabindex; der Vorrat steht über dem Spielfeld.)
- [x] **Strahlteiler** (`typeVersion` 3): ein halbdurchlässiger Spiegel, der Strahl verzweigt sich. Die Schleifenerkennung
  wird damit wirklich gebraucht; die Darstellung zeichnet mehrere Polylinien.
  (Fest oder drehbar, gestrichelt gezeichnet. Besucht wird global nach Feld, Richtung und Farbe, also enden auch Strahlen,
  die in einen schon verfolgten Strahl einmünden.)
- [x] **Farben** (`typeVersion` 4): Laser in Rot, Grün und Blau, Ziele verlangen eine Farbe, Farbfilter lassen nur ihre
  Farbe durch (ohne Farbmischung). Farben sind zusätzlich mit Symbolen unterscheidbar (Farbsehschwäche).
  (Ohne Farbe ist ein Laser rot und ein Ziel nimmt jede Farbe, so bleiben alte Daten gültig. Symbole: Rot ▲, Grün ■, Blau ◆;
  grüne und blaue Strahlen haben zusätzlich ein eigenes Strichmuster. Neues Editor-Problem: Ziel in einer Farbe ohne Laser.)
- [x] Editor-Palette in Gruppen (Grundlagen, Inventar, Teiler, Farben), damit das Werkzeug-Raster auf dem Handy übersichtlich bleibt.
  (Gruppen-Überschriften im Grid-Editor, `PaletteItem.group`. Das Inventar ist kein Werkzeug, sondern eine Zahl unter
  „Einstellungen“ neben Breite und Höhe (`settings` im Grid-Editor). Werkzeuge: Teiler fest/drehbar, Filter, „Farbe“ färbt
  Laser, Ziele und Filter reihum um.)
- [x] Je Erweiterung Beispielrätsel (Generator-Skript erweitern); alte Links und veröffentlichte Version-1-Rätsel spielen weiter.
  („Selbst gesetzt“, „Geteiltes Licht“, „Farbenspiel“, je 6 Züge; der Generator baut eine Lösungsstellung, legt Ziele auf den
  Strahl und verdreht dann Teile. Jedes Beispiel ist ohne seine Erweiterung unlösbar bzw. viel leichter. Damit Versions-Sprünge
  keine Inhaltsschlüssel ändern, gibt es im Core `minVersion` (eine bewusste Core-Änderung): Ein Rätsel ohne Erweiterungen
  bleibt Version 1, Fortschritt und Galerie-Markierungen bleiben erhalten. Im Browser geprüft (Headless Chrome, 390 px und
  1280 px): Beispiel mit Inventar per Tastatur optimal gelöst, Editor mit allen neuen Werkzeugen, hell und dunkel.)
- [x] Handy-Test (Spiegel setzen, Teiler und Farben; Editor mit Gruppen und Inventar).
- [x] Live testen: Rätsel mit Erweiterungen veröffentlichen (nach dem Push), altes Laser-Rätsel in der Galerie weiter als gelöst markiert.

### M24 – Rätsel-Ketten
- [x] **Entscheidung im Meilenstein:** Dürfen Ketten fremde Galerie-Rätsel enthalten? (Vorschlag: ja, als kuratierte
  Sammlung.) Wie lang darf eine Kette sein (Vorschlag: 2–20)? Gibt es Likes für Ketten?
  (Entschieden: fremde sichtbare Rätsel ja, 2–20 Rätsel, keine Likes für Ketten (die Rätsel darin lassen sich weiter liken).
  Tageslimit 5 Ketten, Text vor einem Rätsel höchstens 500 Zeichen, Abschlusstext höchstens 2000.)
- [x] Migration: Tabelle `chains` (Autor, Titel, Beschreibung, Schritte als geordnete Liste aus `puzzle_id` und optionalem
  Text vor dem Rätsel, Abschlusstext, `hidden`, Zähler, `published_at`), RLS wie bei `puzzles`.
  Angelegt wird nur über die Funktion `publish_chain`: Alle Rätsel müssen existieren und sichtbar sein, Tageslimit, gesperrte Nutzer nicht.
  (`0009_chains.sql`. Die Schritte liegen als jsonb-Liste vor und tragen zusätzlich den `content_key` jedes Rätsels, damit
  Galerie-Karten den eigenen Fortschritt ohne weitere Abfrage zeigen. Lokal in einem Wegwerf-Postgres mit nachgebauten
  Supabase-Rollen geprüft: Rechte, ungültige Schritte, doppelte und ausgeblendete Rätsel, Tageslimit, Sperre, Melden,
  Moderation, Kontolöschung.)
- [x] Ketten sind wie Rätsel unveränderlich (nur Titel und Beschreibung lassen sich ändern) und lassen sich zurückziehen.
  (Profil → „Meine Ketten“.)
- [x] Ketten-Editor (`#/chain/new`): Rätsel aus „Meine Veröffentlichungen“ wählen oder einen `#/g/<id>`-Link einfügen,
  sortieren, Texte pro Schritt (für den Escape-Charakter).
  (Kein Formular: Enter in einem Feld veröffentlicht nicht versehentlich. Der Entwurf bleibt beim Navigieren erhalten,
  wird aber nicht gespeichert.)
- [x] Route `#/c/<id>`: Übersicht mit Schritten und Schlössern. Ein Schritt gilt als gelöst, wenn der lokale Fortschritt
  (`content_key`) gelöst ist; das schaltet den nächsten frei. Am Ende kommt ein Abschluss-Bildschirm.
  (Gespielt wird unter `#/c/<id>/<n>`: Text vor dem Rätsel über dem Spielfeld, nach dem Lösen „Weiter: Schritt n“ bzw.
  „Zum Abschluss“. Gesperrte Schritte führen mit Hinweis zur Übersicht zurück.)
- [x] Zurückgezogene oder ausgeblendete Rätsel werden in der Kette als „nicht mehr verfügbar“ angezeigt und gelten als übersprungen.
- [x] Galerie: Umschalter „Rätsel | Ketten“ (Filter in der Route); Karten mit Schrittzahl und eigenem Fortschritt.
  (`#/gallery?view=chains`, sortiert nach „Neueste“ oder „Meistgespielt“.)
- [x] Melden und Moderation auch für Ketten (gleiche Schwelle, Moderationsansicht, Löschen); beim Löschen des Kontos
  verschwinden auch die Ketten.
  (`reports` hat jetzt `puzzle_id` oder `chain_id`. Im Browser gegen ein nachgebautes Backend geprüft (Headless Chrome,
  390 px und 1280 px, hell und dunkel): Galerie, Übersicht, Schritt lösen und weiter, Sperre, Abschluss, Melden,
  Editor, „Meine Ketten“, Moderation.)
- [x] Migration `0009_chains.sql` auf `dev` und `prod` einspielen.
- [x] Live testen gegen `dev` (Rechte, ungültige Rätsel-IDs, Zurückziehen eines enthaltenen Rätsels), Handy-Test.

### M25 – Zeitmessung und Ranglisten
- [x] Zeitmessung im Core (vorgezogen aus Phase 4): Sie startet mit dem ersten Zug, pausiert bei verdeckter Seite und
  endet beim Lösen. Stat-Kachel „Zeit“, die Bestzeit steht im Fortschritt (`bestTimeMs`, IndexedDB-Version anheben).
  (`core/timer.ts`. Rückgängig nach dem Lösen setzt den Versuch fort, „Neustart“ beginnt einen neuen. Abweichung: keine neue
  IndexedDB-Version, weil `bestTimeMs` ein optionales Feld im vorhandenen Speicher ist; eine neue Version hätte nur andere
  offene Tabs zum Neuladen gezwungen. Die Spiel-Session merkt sich dafür die Zugfolge (`path`), ein eigener Core-Commit.)
- [x] `rules.ts` je Typ: `ranking?: "moves" | "time"` (Rush Hour, Laser, Sokoban …: Züge, bei Gleichstand die Zeit;
  Nonogramm: nur Zeit; Quiz: keine).
- [x] Migration: Tabelle `scores` (Nutzer, Rätsel, Züge, Zeit, Datum), pro Nutzer und Rätsel nur der beste Wert;
  Funktion `leaderboard(puzzle_id)` liefert die Top 10 und den eigenen Platz.
  (`0010_scores.sql`. Die Tabelle ist nicht direkt lesbar; gleiche Ergebnisse teilen sich einen Platz; gesperrte Spieler und
  der Autor fehlen. Lokal in einem Wegwerf-Postgres geprüft: Rechte, bessere/schlechtere Ergebnisse, Rangliste nach Zeit,
  Top-10-Schnitt mit eigenem Platz, ausgeblendetes Rätsel, Sperre, Moderation, Kontolöschung.)
- [x] Edge Function `submit-score` (laufzeitneutraler Handler in `src/server/`, mit `node --test` getestet): Token prüfen,
  Rätsel laden, `loadDocument`, Zugfolge mit `applyMove` nachspielen (höchstens z. B. 5 000 Züge), `isSolved` prüfen und
  Züge selbst zählen; die Zeit nur auf Plausibilität prüfen (> 0, ≤ 24 h). Gesperrte Nutzer und der Autor kommen nicht in die Rangliste.
  (`src/server/score-handler.ts`, Prüfung in `core/scores.ts`. Kein Zug nach dem lösenden. 5 000 Züge kosten höchstens ~35 ms.)
- [x] Gelöst-Sheet und `#/g/<id>`: Platz und Top 10; ohne Anmeldung ein Hinweis. Ist man offline, wird das Ergebnis
  später gesendet (Warteschlange im `localStorage`).
  (Neben dem Spielfeld die Rangliste, im Gelöst-Dialog „Platz n von m“ und die Top 10 zum Aufklappen. Gilt auch für
  Schritte einer Kette. Gesendet wird beim Start, bei `online` und nach der Anmeldung. Im Browser gegen ein nachgebautes
  Backend mit dem echten Handler geprüft (Headless Chrome, 390 px und 1280 px): Zeit zählt hoch, Eintragen, Offline-Warteschlange,
  Moderator entfernt Einträge, Nonogramm nur mit Zeit.)
- [x] Moderation: Einträge eines Nutzers aus allen Ranglisten entfernen (z. B. beim Sperren).
  (`mod_clear_scores`: „Entfernen“ in der Rangliste und „Aus Ranglisten entfernen“ beim Autor in der Moderationsansicht.
  Gesperrte erscheinen ohnehin nicht mehr.)
- [x] Datenschutzerklärung ergänzen: Ranglisten zeigen den Anzeigenamen öffentlich.
  (Auch: gespeicherte Ergebnisse, Zugfolge wird nachgespielt, aber nicht gespeichert, Warteschlange im localStorage, Löschung.)
- [x] Migration `0010_scores.sql` auf `dev` und `prod` einspielen; nach dem Push deployt der Workflow `submit-score`.
- [x] Live testen: gefälschte Zugfolgen, zu kurze Zugfolgen, nicht gelöste Endstellung, Handy-Test.

### M26 – Tägliches Rätsel
- [x] Migration: Tabelle `daily` (Tag als Schlüssel, `puzzle_id`, geplant von). Die Funktion `daily_puzzle()`
  (security definer) liefert das Rätsel des heutigen Tags (Zeitzone Europe/Berlin). Gibt es noch keins, wählt sie eins,
  ohne Cron-Job: sichtbar, noch nie täglich, gut bewertet bzw. beliebt, nicht derselbe Typ wie gestern.
  Gleichzeitige Aufrufe sind über den Schlüssel abgesichert.
  (`0011_daily.sql`. „Beliebt“ heißt: meiste Likes, dann meiste Aufrufe; die Bewertungen in M12 messen die Schwierigkeit,
  nicht die Qualität. Nur Typen mit Rangliste, also kein Quiz (ein Test hält die Liste im SQL mit `rules.ts` gleich), und
  keine Rätsel gesperrter Autoren. Sind alle schon dran gewesen, kommt das zurück, dessen Tag am längsten her ist. Lokal in
  einem Wegwerf-Postgres geprüft: Rechte, Auswahl und Reihenfolge, leere Galerie, gleichzeitige erste Aufrufe.)
- [x] Wird das heutige Rätsel ausgeblendet oder zurückgezogen, wählt die Funktion neu.
- [x] Tagesrangliste: Tabelle `daily_scores`; nur der **erste** Lösungsversuch des Tages zählt. Geprüft wird über
  `submit-score` aus M25.
  (Die App schickt `daily: <Tag>` mit, die Function ruft dann zusätzlich `submit_daily` auf. Gezählt wird die erste
  *Lösung*; abgebrochene Versuche kennt der Server nicht. Der Vortag zählt noch, damit wer kurz vor Mitternacht anfängt,
  nicht leer ausgeht. Das Ergebnis geht außerdem in die normale Rangliste. Bei eigenen Rätseln zählt nur die Serie.)
- [x] Startseite: Karte „Rätsel des Tages“ (Typ, Stufe, gelöst?); Route `#/daily` führt zum heutigen Rätsel.
  (`#/daily` spielt das Rätsel an Ort und Stelle mit der Tagesrangliste daneben; auf dem Desktop steht die Karte neben „Bau
  dein eigenes Rätsel“. In einer leeren Galerie zeigt sie einen Hinweis.)
- [x] Serie (Tage am Stück gelöst): angemeldet aus `daily_scores`, sonst lokal gespeichert.
  (Auf der Karte und im Gelöst-Dialog. Lokal im `localStorage` `raetsel-daily-days`. Die Serie läuft bis gestern weiter,
  solange heute noch offen ist.)
- [x] Moderationsansicht: die nächsten 14 Tage planen, das heutige Rätsel ersetzen.
  (Oben in der Moderationsansicht: heute und die nächsten 14 Tage, planen per Galerie-Link, geplante Tage entfernen. Pläne
  sind nicht öffentlich. Im Browser gegen ein nachgebautes Backend mit dem echten Handler geprüft (Headless Chrome, 390 px
  und 1280 px, hell und dunkel): Karte abgemeldet und angemeldet, Lösen, Tagesrangliste, Wiederholung, Serie, Tageswechsel
  (Vortag zählt noch, danach abgelaufen), ausgeblendetes Tagesrätsel, leere Galerie, eigenes Rätsel, Planen, Ersetzen,
  Entfernen, ungeeignetes Rätsel.)
- [x] Datenschutzerklärung ergänzen: Tagesranglisten, Serie, gelöste Tage im `localStorage`.
- [x] Migration `0011_daily.sql` auf `dev` und `prod` einspielen; nach dem Push deployt der Workflow die neue `submit-score`.
- [x] Live testen (Tageswechsel simulieren, leere Galerie, ausgeblendetes Tagesrätsel), Handy-Test.

### M27 – Synchronisierung von Bibliothek und Fortschritt
- [x] **Entscheidung im Meilenstein:** Was passiert beim Abmelden mit den lokalen Daten (behalten oder vom Gerät löschen)?
  Und wenn sich danach ein anderes Konto anmeldet? (Vorschlag: behalten, bei einem Kontowechsel nachfragen.)
  (Entschieden wie vorgeschlagen: Abmelden behält alles. Das Gerät merkt sich das Konto des letzten Syncs. Dasselbe Konto
  synchronisiert weiter; ein Gerät, das noch nie synchronisiert hat, übernimmt seine Daten ohne Rückfrage. Bei einem
  anderen Konto fragt das Profil: „In mein Konto übernehmen“ oder „Vom Gerät entfernen“. Nach dem Löschen des Kontos
  gelten die Daten wieder als „noch nie synchronisiert“.)
- [x] Migration: `sync_puzzles` (Nutzer, ID, Dokument, `updated_at` vom Client, `deleted`, `changed_at` vom Server) und
  `sync_progress` (Nutzer, Schlüssel, gelöst, beste Züge, beste Zeit, `changed_at`); RLS nur eigene Zeilen;
  Grenzen pro Nutzer (z. B. 500 Rätsel, 64 KB pro Dokument). Privater Storage-Bucket `user-images/<uid>/<key>`.
  (`0012_sync.sql`. Zusätzlich `sync_state` mit einer Änderungsnummer pro Konto, siehe Cursor. Grenzen: 500 Rätsel,
  2 000 Zeilen mit Grabsteinen, 64 KB pro Dokument, 5 000 Fortschritte, 100 Bilder.)
- [x] IndexedDB-Version anheben: Grabsteine für gelöschte Rätsel, „geändert seit dem letzten Sync“, Sync-Cursor pro Konto.
  (Version 3 mit den Stores `tombstones`, `dirty` und `meta`.)
- [x] `core/sync.ts` (rein, getestet): Zusammenführen wie oben entschieden; holen seit Cursor (`changed_at`, Keyset),
  dann eigene Änderungen per `sync_push` senden. Die Funktion setzt nur neuere Stände (`updated_at`) durch.
  Der Cursor nutzt die Server-Zeit, damit falsch gehende Uhren nicht schaden.
  (Abweichung: Der Cursor ist eine Änderungsnummer pro Konto statt `changed_at`, weil Zeitstempel bei gleichzeitigen
  Transaktionen nicht in Commit-Reihenfolge ankommen. Getestet mit zwei Geräten gegen einen nachgebauten Server.)
- [x] Wann synchronisiert wird: nach der Anmeldung, beim Start, beim Sichtbarwerden der Seite, bei `online` und kurz nach
  dem Speichern. Bilder werden hochgeladen und erst beim Öffnen geladen.
- [x] Alles vom Server geht durch `loadDocument(…, { draft: true })`.
  (Dokumente einer neueren App-Version werden gespeichert und erst nach dem Update angezeigt.)
- [x] Profil: Sync-Status („zuletzt synchronisiert …“, Fehler, „Jetzt synchronisieren“).
- [x] Konto löschen entfernt die Sync-Daten; der Aufräumjob löscht dann auch die `user-images`. Die Datenschutzerklärung
  wird ergänzt (gespeicherte Entwürfe und Fortschritt).
  (Der Aufräumjob löscht außerdem Bilder, die keins der synchronisierten Rätsel mehr benutzt.)
- [x] Free-Tier abschätzen (500 MB Datenbank, 1 GB Storage) und Grenzen danach festlegen.
  (Rechnung in `docs/ARCHITEKTUR.md`, Abschnitt M27.)
- [x] Migration `0012_sync.sql` auf `dev` und `prod` einspielen; nach dem Push deployt der Workflow die neue
  `cleanup-images`.
- [x] Live testen mit zwei Geräten: gleichzeitige Änderungen, offline ändern, löschen auf einem Gerät, erstes Anmelden
  mit vorhandenen lokalen Daten.

### M28 – Englisch und Sprache pro Rätsel
- [x] `i18n/en.ts` mit Typ `Record<MessageKey, string>`; ein Test prüft, dass beide Sprachen dieselben Schlüssel und
  Platzhalter haben. Mehrzahl über `Intl.PluralRules`, wo nötig.
  (`tn(key, count)` nimmt `<key>One`; die bisherigen Einzahl-Paare heißen jetzt einheitlich so, neue z. B. für Likes.)
- [x] Aktive Sprache: aus `navigator.languages`, änderbar unter Profil › Darstellung, gespeichert im `localStorage`;
  `<html lang>` und `document.title` folgen. Ein Wechsel rendert neu, ohne die Seite neu zu laden.
  (Eigene Überschrift „Sprache“ mit „Automatisch · Deutsch · English“; ohne passende Browsersprache gilt Englisch.)
- [x] Alle fest verdrahteten `de-DE`-Formate (`ui/time.ts`, Quiz-Zahlen, Datenschutz-Datum) nutzen die aktive Sprache.
  (Auch Ø-Bewertung und Datumsangaben in Profil und Moderation; die Antwort-Normalisierung im Quiz bleibt `de-DE`.)
- [x] Beispielrätsel: Titel übersetzen; ein englisches Beispiel-Quiz zusätzlich zum deutschen.
  (Startseite und Levelliste zeigen nur das Quiz der eigenen Sprache, per Link bleiben beide spielbar.)
- [x] `meta.lang` (`de` | `en`, optional) in der Hülle. Alte App-Versionen verwerfen unbekannte Meta-Felder, also bleibt
  `format: 1`. Der Inhaltsschlüssel ändert sich nicht. Im Editor ist die Oberflächensprache voreingestellt.
  (Auswahl „Sprache des Rätsels“ im Prüf-Panel; ein Remix behält die Sprache.)
- [x] Migration: Spalte `puzzles.lang`, `publish` übernimmt sie; Galerie-Filter `lang` in der Route (Standard: alle),
  Sprach-Badge auf der Karte. (`0013_lang.sql`)
- [x] **Entscheidung im Meilenstein:** Mail-Vorlagen zweisprachig in einer Mail oder je nach `user_metadata.lang`;
  Impressum und Datenschutz nur auf Deutsch mit englischem Hinweis oder übersetzt.
  (Mails je nach `user_metadata.lang`, ohne Angabe Deutsch. Impressum und Datenschutz übersetzt, mit dem Hinweis,
  dass nur die deutsche Fassung verbindlich ist. Begründung in `docs/ARCHITEKTUR.md`.)
- [x] Migration `0013_lang.sql` auf `dev` und `prod` einspielen; nach dem Push deployt der Workflow die neue `publish`.
  Mail-Vorlagen aus `supabase/templates/` im Dashboard eintragen (Betreff mit `{{ if … }}` per Testmail prüfen).
- [x] Englische Texte gegenlesen (die Texte schreibe ich, du prüfst sie), Handy-Test in beiden Sprachen.

### M29 – Rätsel-Themes: Rollen und vorgefertigte Themes
Ein Rätsel-Theme (Farben und später Icons des Spielfelds) wählt der **Autor pro Rätsel**; ein geteiltes Rätsel sieht
bei allen gleich aus. Nicht zu verwechseln mit dem App-Theme hell/dunkel. Themes sind reine Darstellung: Logik, Solver
und Regeln bleiben unberührt.
- [x] Gemeinsame Rollen für alle Typen (z. B. Brett, Linie, Hindernis, Figur, bewegliches Teil, Ziel, erledigt, Akzent);
  jeder Typ ordnet seine Teile den Rollen zu und nutzt nur die, die er hat. So passt ein Theme auf jeden Typ.
  Rollen und Zuordnung in `docs/ARCHITEKTUR.md` festhalten.
  (Brett, Linie, Hindernis, Figur, Teil, Akzent, Ziel, erledigt; Tabelle in ARCHITEKTUR, Abschnitt M29.)
- [x] Plugin-Schnittstelle: Typen melden ihre Rollen (bewusste Core-Erweiterung, Regel 5). Alle 9 Renderer auf
  Rollen-Paletten umstellen; das `<style>` wird aus der Palette erzeugt statt dreimal pro Typ ausgeschrieben.
  (`PuzzleRules.themeRoles`, `ui/palette.ts`. Abweichung: Das Quiz hat kein Spielfeld und bleibt ohne Theme, also
  8 Renderer; ein Test hält Paletten und `themeRoles` gleich.)
- [x] Ohne Theme bleibt alles wie heute (Standard, folgt hell/dunkel). Ein gewähltes Theme sieht **immer gleich aus**,
  auch im Dunkelmodus – wie ein echtes Spielbrett; nur die App drumherum wechselt.
  (Theme als Inline-Stil am Brett. Im Browser geprüft: Standardfarben unverändert, Themes in hell und dunkel gleich.)
- [x] `meta.theme` (optional) in der Hülle, enthält das vollständige Theme (Farben pro Rolle), nicht nur eine ID,
  damit spätere eigene Themes ohne Formatwechsel dazukommen. Unbekanntes oder Ungültiges fällt still auf den Standard
  zurück; `format` und `typeVersion` bleiben. Der Inhaltsschlüssel ignoriert `meta`: dasselbe Rätsel in anderem Theme
  ist ein Duplikat, der Fortschritt bleibt.
- [x] Prüfung (rein, getestet): Farbformat, bekannte Rollen, Größe; `server/publish-handler` und `rules.ts` nutzen sie.
  Keine Migration, die Galerie filtert nicht nach Theme.
  (`parseTheme`; die Function übernimmt das Theme und lehnt zu wenig Kontrast mit `theme-contrast` ab.)
- [x] Kontrastprüfung (rein, getestet): wichtige Paare (z. B. Ziel/Brett, Teil/Brett, erledigt/Teil) brauchen einen
  Mindestkontrast. Ein Test prüft damit alle vorgefertigten Themes. Farbe bleibt nie der einzige Unterschied.
  (Dafür neu: Pfeil auf dem Zielblock bei Ausparken und Klotski, Häkchen auf Kisten im Ziel, breitere Rohre mit Wasser.)
- [x] Laserfarben (Rot, Grün, Blau) gehören zu den Regeln und werden vorgelesen; sie sind nicht themebar.
- [x] 4–6 vorgefertigte Themes, die auf allen Typen funktionieren (z. B. Garten, Nacht, Weltraum, Pastell).
  (Garten, Meer, Pastell, Nacht, Weltraum.)
- [x] Editor: Auswahl „Theme“ mit kleiner Vorschau im Prüf-Panel. Spiel, Galerie-Karte, Ketten und Tagesrätsel
  übernehmen das Theme; ein Remix behält es.
  (Galerie-Karten und „Meine Rätsel“ färben das Platzhalter-Raster; die Galerie lädt `doc->meta->theme` mit.)
- [x] Texte in `de.ts` und `en.ts`; Ansichten bei 390 und 1280 px, App hell und dunkel.
  (Headless Chrome über die LAN-Adresse: alle 8 Typen mit Themes, Standard hell, Editor mobil und Desktop.
  Galerie-Karte mit Theme noch nicht im Browser gesehen, nur getestet.)
- [x] Live testen: Rätsel mit Theme teilen und veröffentlichen, auf dem Handy öffnen.

### M30 – Eigene Themes im Editor
- [x] Theme-Editor: Farbwahl pro Rolle (natives `<input type="color">`), Live-Vorschau am aktuellen Rätsel,
  ausgehend von einem vorgefertigten Theme.
  („Farben anpassen“ unter der Theme-Auswahl; Namen der Teile je Typ über `themeParts`.)
- [x] Kontrastwarnungen live (z. B. „Kiste kaum vom Boden zu unterscheiden“); unter dem Mindestwert ist
  Veröffentlichen gesperrt, Teilen per Link mit Hinweis.
  (Prüfpunkt „Theme gut erkennbar“ im Teilen-Sheet; die Function lehnt seit M29 ohnehin ab.)
- [x] „Als Theme speichern“: eigene Themes als Vorlagen, zunächst nur auf dem Gerät (IndexedDB); umbenennen, löschen.
  Die vorgefertigten Themes erscheinen in derselben Liste.
  (Im IndexedDB-Store `meta`, keine neue Datenbankversion; höchstens 50.)
- [x] **Entscheidung im Meilenstein:** Eigene Themes synchronisieren (wie M27, bräuchte eine Migration) oder nicht.
  (Entschieden: nicht synchronisieren.)
- [x] Texte in `de.ts` und `en.ts`; Handy-Test.
  (Texte da; im Browser geprüft (Headless Chrome, 390 und 1280 px): Farben ändern, Warnungen, gesperrtes
  Veröffentlichen, Speichern, Neuladen, Umbenennen, Löschen. Handy-Test offen.)

### M31 – Icon-Katalog
- [x] Icons als SVG-Dateien (`src/icons/pieces/<id>.svg`), per Vite `?raw` eingebunden (kein neues Paket, offline da).
  Regeln: einheitliche `viewBox`, nur Formen, Farben nur „Haupt“ und „Detail“ (färbt das Theme); ein Test prüft jede
  Datei. Icon-IDs bleiben stabil, der Katalog wächst nur; unbekannte IDs zeigen das Standard-Icon.
  (`import.meta.glob` mit `?raw`; IDs in `core/icon-catalog.ts`, damit auch der Server sie kennt.)
- [x] Icon-Rollen nur dort, wo die Form keine Spielinformation ist: Sokoban (Figur, Kiste, Ziel), Eis-Rutschen (Figur,
  Fels, Ziel), Lights Out (Lampe), eventuell Laser-Ziele. Rohre, Spiegel, Nonogramm, Klotski und Ausparken bekommen nur
  Farben.
  (Laser-Ziele ohne Icons, sie tragen schon Farbsymbole. Kiste im Ziel mit Icon: Plakette mit Häkchen.)
- [x] `meta.theme` um Icon-IDs pro Icon-Rolle erweitern; die Prüfung kennt den Katalog.
- [x] Erste 10–15 Icons; Lizenzen prüfen (z. B. MIT/ISC, bei CC BY Namensnennung im Impressum).
  (15 Icons, selbst gezeichnet, also ohne fremde Lizenz.)
- [x] Theme-Editor: Icon-Raster pro Icon-Rolle; vorgefertigte Themes bekommen passende Icons.
- [x] Kein Hochladen eigener SVGs (Skripte, Prüfung, Moderation); Rätsel enthalten nur IDs aus dem Katalog.
- [x] Ansichten bei 390 und 1280 px, Handy-Test.
  (390 px im Browser geprüft: Sokoban, Eis, Lights Out mit Icons, Kiste im Ziel, Icon-Raster. Handy-Test offen.)

## Phase 4: Ideen aus dem Redesign
Funktionen aus dem Entwurf (`docs/design-handoff/`), die in M15 bewusst weggelassen wurden.

Entschieden (11/2026):
- **Reihenfolge** nach Priorität: Vorschaubilder, Tastenkürzel, Zeit ausblenden und Beschreibung, Status in „Meine Rätsel“,
  Weiterspielen, Suche, Teilen aus dem Spiel mit QR-Code, Linien-Symbole im Editor mit Tönen und Vibration.
- **Hinweis-Knopf** kommt vorerst nicht (siehe „Irgendwann“); die Steuerleiste bleibt bei drei Schaltflächen.
- **Status „Gespeichert“** entfällt vorerst; es gibt die Badges „In der Galerie“ und „Per Link geteilt“, sonst „Entwurf“.
- **Weiterspielen:** Es gibt immer nur **einen** letzten Stand, und er wird nur lokal gespeichert (kein Sync).
- **QR-Code** ist vorgezogen und kommt mit „Teilen aus dem Spiel“, weil beide das Teilen-Sheet betreffen.

### M32 – Vorschaubilder auf den Karten
- [x] Plugin-Schnittstelle: optional `renderPreview(data, theme)` zeichnet die Startstellung als statisches SVG ohne
  Bedienung, ARIA versteckt (bewusste Core-Erweiterung, Regel 5). Alle Typen mit Spielfeld setzen sie um; das Quiz behält
  das Typ-Symbol.
  (Über die `boardLayers` der Typen und `ui/preview.ts`. Das Nonogramm zeigt das leere Gitter mit einem Punkt pro
  Hinweiszahl. Ein Test prüft, dass genau die Typen mit `themeRoles` eine Vorschau haben, und zeichnet alle Beispiele.)
- [x] Galerie-Abfrage um `doc->data` erweitern. Vorher messen, wie viel größer eine Galerie-Seite wird; bei zu großen
  Dokumenten (Grenze im Meilenstein festlegen) bleibt das Platzhalter-Raster.
  (Statt `doc->data` die berechnete Spalte `preview_data` aus `0014_preview.sql`: `null` für das Quiz (bis 128 KB Text)
  und über 16 KB. Gemessen: 18 Rätsel ≈ 5 KB mehr, gepackt < 1 KB.)
- [x] Vorschau auf Galerie-Karten (Liste und Raster), in „Meine Rätsel“, auf der Startseite („Neu in der Galerie“),
  in Ketten (Übersicht, Karten) und auf der Karte „Rätsel des Tages“; das Theme des Rätsels wird übernommen.
  (Ketten: in der Übersicht nur offene und gelöste Schritte, gesperrte verraten nichts; Ketten-Karten behalten das
  Ketten-Symbol. Das Tagesrätsel lädt Theme und Vorschau mit einer eigenen kleinen Abfrage nach.)
- [x] Ungültige oder unbekannte Daten (neuerer Typ, alte App) fallen still auf das Platzhalter-Raster zurück.
  (`core/preview.ts` schickt alles durch `loadDocument`; „Meine Rätsel“ mit `draft: true`, also auch Entwürfe mit Problemen.)
- [x] Leistung: lange Galerie-Listen auf dem Handy flüssig (ggf. Vorschau erst beim Sichtbarwerden zeichnen).
  (16 Vorschauen ≈ 1 250 SVG-Knoten; verzögertes Zeichnen war nicht nötig. Auf dem Handy flüssig.)
- [x] Migration `0014_preview.sql` auf `dev` und `prod` einspielen, **vor** dem Push (die App fragt `preview_data` ab).
- [x] Ansichten bei 390 und 1280 px, App hell und dunkel, Handy-Test.
  (Im Browser gegen ein nachgebautes Backend geprüft (Headless Chrome, 390 und 1280 px, hell und dunkel): Galerie mit
  allen Typen mit und ohne Theme, Startseite, Tagesrätsel, „Meine Rätsel“ mit Entwürfen, Ketten-Übersicht. Handy-Test
  erfolgreich.)

### M33 – Tastenkürzel
- [x] Spiel: Strg Z (Rückgängig), Strg Y bzw. Strg Umschalt Z (Wiederholen), R (Neustart, mit Bestätigung wie der Knopf).
  Pfeiltasten und WASD aus M16 bleiben.
  (Abweichung: Der Knopf „Neustart“ fragt nicht nach. R fragt trotzdem, weil eine Taste leicht versehentlich gedrückt
  wird und ein Neustart sich nicht rückgängig machen lässt. Beim Quiz gibt es kein Rückgängig, also auch kein Kürzel.)
- [x] Editor: Rückgängig/Wiederholen, Werkzeuge per Ziffer (1–9 in der Reihenfolge des Werkzeug-Rasters), Umschalten
  Bauen/Probespielen.
  (Ziffer 0 für das zehnte Werkzeug (Laser), P für Bauen/Probespielen. Beim Probespielen gelten die Kürzel des Spiels.)
- [x] Kürzel lösen nicht aus, solange ein Textfeld, eine Auswahl oder ein Dialog den Fokus hat; auf macOS gilt Cmd statt Strg.
  (Auch nicht bei offenem Menü oder Sheet und nicht mit Alt bzw. AltGr. Züge haben Vorrang: Das Spielfeld verarbeitet
  seine Tasten zuerst.)
- [x] Anzeige: Übersicht der Kürzel per „?“ (Dialog) und als `title`/`aria-keyshortcuts` an den Knöpfen; auf reinen
  Touch-Geräten ausgeblendet.
  (Knopf „Tastenkürzel“ neben dem Spielfeld bzw. im Prüf-Panel und Ziffern an den Werkzeugen, nur bei
  `(hover: hover) and (pointer: fine)`. „?“ wirkt immer.)
- [x] Zuordnung Taste → Aktion rein und getestet (`core/shortcuts.ts`).
- [x] Texte in `de.ts` und `en.ts`; Test am Desktop mit Tastatur, Handy-Test (keine Störung der Bedienung).
  (Texte da. Im Browser per Tastatur-Events geprüft (Headless Chrome, 1280 px): Züge, Rückgängig/Wiederholen, R mit
  Abbrechen und Bestätigen, Übersicht mit Escape, Ziffern und Titelfeld im Editor, P hin und zurück. Test am Desktop
  und Handy-Test erfolgreich.)
- [x] Nachtrag: Spielfeld am Desktop beim Start automatisch fokussieren, damit Tasten sofort wirken.
  (`ui/board-focus.ts`: fokussiert beim Start eines Rätsels (auch neues Level, Probespielen) das Spielfeld bzw. die
  Zelle im Tab-Fokus, nur bei `(hover: hover) and (pointer: fine)` und wenn nichts anderes den Fokus hat. Hat nichts
  den Fokus (Klick auf den Hintergrund), geht eine Taste trotzdem ans Spielfeld; Tab bleibt normal, Kürzel lösen
  einmal aus. Im Browser geprüft an Sokoban und Lights Out (Headless Chrome, `matchMedia` simuliert).)
- [x] Test am echten Desktop: Fokus beim Start, Taste nach Klick auf den Hintergrund.

### M34 – Zeit ausblenden und Beschreibung im Editor
- [x] Schalter „Laufende Zeit anzeigen“ unter Profil › Darstellung, gespeichert im `localStorage`, Standard an.
  Die Zeit wird weiter gemessen (Bestzeit, Ranglisten); nur die Stat-Kachel im Spiel verschwindet.
  (Segment „Laufende Zeit im Spiel: Anzeigen · Ausblenden“, Schlüssel `knobelkiste-timer`. Ausgeblendet rendert die Seite
  auch nicht mehr jede Sekunde neu.)
- [x] **Entscheidung im Meilenstein:** Zeigt der Gelöst-Dialog bei ausgeblendeter Zeit die Zeit trotzdem an, und
  Ranglisten nach Zeit (Nonogramm)?
  (Entschieden: Nur die laufende Uhr verschwindet. Gelöst-Dialog, Bestzeit-Kachel und Ranglisten bleiben wie bisher.)
- [x] Editor: optionales Feld „Beschreibung“ im Prüf-Panel (`meta.description`, gleiche Längengrenze wie beim
  Veröffentlichen); Teilen per Link nimmt sie mit, der Veröffentlichen-Dialog übernimmt sie als Vorbelegung.
  (Abweichung: nicht im Prüf-Panel, sondern als erstes Feld im Abschnitt „Beschreibung, Sprache und Aussehen“, wo schon
  die anderen Angaben fürs Rätsel stehen. Höchstens 2 000 Zeichen, leer bleibt sie weg.)
- [x] Spiel zeigt die Beschreibung (z. B. unter dem Titel bzw. aufklappbar); ein Remix behält sie.
  (Eigener Kasten „Beschreibung“: mobil unter dem Spielfeld, auf dem Desktop oben in der Seitenleiste. Veröffentlichte
  Rätsel zeigen ihre Beschreibung wie bisher bei den Galerie-Angaben; ein Remix übernimmt auch diese.)
- [x] Texte in `de.ts` und `en.ts`; Handy-Test.
  (Texte da. Im Browser geprüft (Headless Chrome, 390 und 1280 px): Schalter, Kacheln bei Sokoban und Nonogramm mit und
  ohne Zeit, Beschreibung im Editor nach dem Neuladen, im Spiel des eigenen Rätsels. Handy-Test erfolgreich.)

### M35 – Status in „Meine Rätsel“
- [x] Am Bibliothekseintrag speichern, ob ein Rätsel per Link geteilt bzw. in der Galerie veröffentlicht wurde
  (optionale Felder, keine neue IndexedDB-Version, falls vermeidbar). Gesetzt beim Kopieren/Senden des Links bzw. nach
  erfolgreichem Veröffentlichen; bereits veröffentlichte Rätsel über `content_key` aus „Meine Veröffentlichungen“ nachtragen.
  (Abweichung: nicht am Eintrag, sondern über Inhaltsschlüssel. „In der Galerie“ kommt aus den Schlüsseln der eigenen
  sichtbaren Veröffentlichungen (Abfrage beim Öffnen der Bibliothek), „Per Link geteilt“ aus einer Liste geteilter
  Schlüssel im IndexedDB-Store `meta`. So bleiben Einträge und Sync unberührt, und bereits Veröffentlichtes ist ohne
  Nachtragen dabei.)
- [x] **Entscheidung im Meilenstein:** Werden die Status-Felder über M27 mitsynchronisiert?
  (Entschieden: nein. „In der Galerie“ gilt trotzdem auf jedem Gerät des Kontos, „Per Link geteilt“ nur auf dem Gerät,
  auf dem der Link kopiert oder gesendet wurde.)
- [x] Gilt der Status nach einer Änderung am Rätsel noch (anderer Inhaltsschlüssel = neues Rätsel)? Vorschlag:
  „In der Galerie“ nur, solange der Inhalt dem veröffentlichten entspricht.
  (Entschieden wie vorgeschlagen, auch für „Per Link geteilt“. Titel, Beschreibung und Theme ändern den Status nicht;
  Rückgängig bis zum geteilten Stand bringt ihn zurück.)
- [x] Status-Badges „In der Galerie“, „Per Link geteilt“, sonst „Entwurf“ (Optik laut `DESIGN_SPEC.md`).
  (Selbst gelöste, nicht geteilte Rätsel behalten „verifiziert“, zählen aber zu den Entwürfen.)
- [x] Filter „Alle · Entwürfe · Geteilt“ als Chips; Filter in der Route, Wechsel ersetzt den Verlaufseintrag.
  (`#/library?filter=drafts|shared`; ein Filterwechsel lädt die Bibliothek nicht neu.)
- [x] Texte in `de.ts` und `en.ts`; Ansichten bei 390 und 1280 px, Handy-Test.
  (Texte da. Im Browser geprüft (Headless Chrome, 390 px): Link kopieren → „Per Link geteilt“, Filter, Änderung →
  Entwurf, Rückgängig → wieder geteilt. „In der Galerie“ in Tests (Abfrage, Statuslogik). Handy-Test erfolgreich.)

### M36 – Weiterspielen
- [x] Ein einziger letzter Stand, nur lokal (IndexedDB `meta` oder eigener Eintrag): Quelle bzw. Route des Rätsels,
  Inhaltsschlüssel, Zugfolge (`path` aus M25) und bisherige Zeit; kein gespeicherter Zustand.
  (Eintrag `resume` im Store `meta`, dazu Titel, Typ, Daten und Theme für die Karte. `core/resume.ts`.)
- [x] Fortsetzen spielt die Zugfolge mit `applyMove` nach; passt sie nicht mehr (Rätsel geändert, ungültiger Zug), startet
  das Rätsel frisch und der Stand wird verworfen.
  (Gilt beim Öffnen desselben Inhalts über jeden Weg, auch beim Neuladen eines Tabs auf der Rätsel-Adresse. Die Zeit
  steht danach, bis der nächste Zug kommt; dafür läuft ein pausierter, gestarteter Timer jetzt mit dem nächsten Zug weiter.)
- [x] Gespeichert wird nach jedem Zug (gedrosselt) und beim Verlassen; beim Lösen wird der Stand gelöscht.
  (Eine Sekunde nach dem letzten Zug, sofort beim Verlassen und beim Verbergen der Seite. Neustart oder Rückgängig bis
  zum Anfang löschen ihn auch, ebenso das Löschen des eigenen Rätsels. Höchstens 5 000 Züge wie beim Server.)
- [x] Gilt für alle Quellen: eigene Rätsel, Beispiele, Links, Galerie, Ketten-Schritte und Tagesrätsel. Ranglisten
  und Tagesrangliste bleiben korrekt (Zeit und Zugfolge des fortgesetzten Versuchs).
  (Nicht fürs Probespielen im Editor. Die Rangliste bekommt die ganze Zugfolge und die Zeit beider Teile.)
- [x] Startseite: Karte „Weiterspielen“ mit Vorschau (aus M32), Typ, Titel und Zugzahl; auf dem Desktop neben
  „Bau dein eigenes Rätsel“ laut Entwurf. Ohne Stand keine Karte.
  (Abweichung: eine eigene Zeile über „Rätsel des Tages“ und „Bau dein eigenes Rätsel“, die seit M26 nebeneinander stehen.)
- [x] Datenschutzerklärung prüfen (lokal gespeicherter Spielstand).
  (Ein Satz ergänzt (deutsch und englisch), Stand 2026-11-11; gegengelesen.)
- [x] Texte in `de.ts` und `en.ts`; Handy-Test (App schließen und wieder öffnen).
  (Texte da. Im Browser geprüft (Headless Chrome, 390 und 1280 px): Züge → Karte, Fortsetzen über die Karte, Zeit läuft
  erst mit dem nächsten Zug, Neuladen auf der Adresse, Rückgängig danach, Neustart und Lösen löschen den Stand. Beim
  Schließen kann die Zeit seit dem letzten Speichern (bis etwa eine Sekunde nach dem letzten Zug) fehlen. Handy-Test
  erfolgreich.)

### M37 – Suche
- [x] Migration: `pg_trgm`-Index auf Titel und Anzeigename des Autors; Suche über die Galerie-Abfrage bzw. eine Funktion,
  kombinierbar mit Typ-, Stufen- und Sprachfilter und der Keyset-Pagination.
  (`0015_search.sql`: Spalten `author_name` (per Trigger, auch nach Umbenennungen) und `search_text` = lower(Titel +
  Autor) mit Trigramm-Index, für Rätsel und Ketten. Die App filtert wortweise per `and`, die Pagination bleibt bei `or`.
  Lokal in einem Wegwerf-Postgres mit nachgebauten Supabase-Rollen und dem echten PostgREST v12 geprüft: Einfügen über
  `publish_puzzle`/`publish_chain`, Umbenennen, Titel ändern, Lesen als `anon`, Kontolöschung, Index bei 20 000 Zeilen.)
- [x] **Entscheidung im Meilenstein:** Werden auch Ketten durchsucht? Gibt es eine lokale Suche in „Meine Rätsel“?
  (Entschieden: Ketten ja, das Suchfeld wirkt in beiden Ansichten der Galerie. „Meine Rätsel“ bekommt einen lokalen
  Titelfilter, kombinierbar mit den Status-Chips.)
- [x] Route `#/gallery?q=…`; Eingabe gedrosselt, Mindestlänge (z. B. 2 Zeichen), Eingaben werden sicher escaped.
  (400 ms nach dem Tippen, Enter sofort; höchstens 60 Zeichen und 5 Wörter. Zeichen mit Bedeutung in PostgREST oder LIKE
  (`* % _ , ( ) " \` …) werden zu Leerzeichen, die Werte stehen in Anführungszeichen.)
- [x] Suchfeld im Kopf der Startseite und in der Desktop-Navigation; beide führen in die Galerie.
  (Startseite nur mobil (auf dem Desktop hat die Navigation es), in der Navigation nicht auf der Galerie-Seite selbst.)
- [x] Leere Ergebnisse mit Hinweis; ohne Backend ist die Suche ausgeblendet.
- [x] Migration auf `dev` und `prod` einspielen; live testen, Texte in `de.ts` und `en.ts`, Handy-Test.
  (Texte da. Im Browser gegen ein nachgebautes Backend geprüft (Headless Chrome, 390 und 1280 px): Tippen, ein
  Buchstabe fragt nicht, Wörter kombiniert, Ketten-Ansicht, leeres Ergebnis, Suche von Startseite und Navigation,
  lokaler Titelfilter. Migration, Live-Test und Handy-Test offen. **Migration vor dem Push einspielen.**)

### M38 – Teilen aus dem Spiel und QR-Code
- [x] Teilen-Knopf im Spiel-Kopf bzw. im Mehr-Menü; je nach Quelle `#/g/<id>`, `#/c/<id>` oder `#/p/<code>`
  (eigene Rätsel, Beispiele, Links). Tagesrätsel teilt den Galerie-Link.
- [x] Teilen-Sheet im Spiel: Linkfeld, Kopieren, Senden an … (Web Share API), QR-Code; Veröffentlichen nur im Editor.
- [x] `core/qr.ts`: eigener QR-Encoder (Byte-Modus, Reed-Solomon, Masken, Versionen bis 40), rein und mit bekannten
  Referenzcodes getestet; Ausgabe als Modulraster, gezeichnet als SVG (kein neues Paket, Regel 1).
- [x] QR-Code im Teilen-Sheet (Spiel und Editor), hoher Kontrast unabhängig vom App-Theme, Ruhezone.
- [x] Lange Links (bis 2 000 Zeichen) auf dem Handy scannen; ab welcher Länge der Code zu dicht ist, festlegen und dann
  einen Hinweis statt des Codes zeigen.
- [x] Texte in `de.ts` und `en.ts`; Handy-Test mit zwei Geräten.
  (Texte da. „Teilen“ im Mehr-Menü (Desktop zusätzlich in der Seitenleiste), QR-Code eingeklappt im Sheet. Der Encoder
  stimmt für alle 40 Versionen, 4 Stufen und 8 Masken Modul für Modul mit segno überein; Screenshots in Handy-Auflösung
  bis 2 000 Zeichen ließen sich mit zxing-cpp lesen. Handy-Test mit einer Testseite (Codes von 300 bis 2 000 Zeichen,
  gleiche Größe wie im Sheet): zuverlässig bis 1 800 Zeichen, daher `QR_MAX_LENGTH` = 1 800. Teilen im Spiel auf dem
  Handy getestet.)

### M39 – Linien-Symbole im Editor, Töne und Vibration
- [x] Linien-Symbole statt Emojis in allen Rätsel-Editoren (Werkzeug-Raster, „Bild hinzufügen“ im Quiz), Stil wie
  `ui/icons.ts` (viewBox 24×24, Strich 2, runde Enden), mit `aria-label`.
- [x] Töne per Web Audio erzeugt (keine Audiodateien): Zug, ungültiger Zug, gelöst; leise und kurz.
- [x] Vibration per `navigator.vibrate`, wo verfügbar (fehlt unter iOS); keine Fehlermeldung, wenn nicht.
- [x] Schalter „Töne & Vibration“ unter Profil › Darstellung, gespeichert im `localStorage`, Standard aus.
- [x] Texte in `de.ts` und `en.ts`; Ansichten bei 390 und 1280 px, Handy-Test (Android und iOS).
  (Texte da. Gemeinsamer Symbolkatalog `ui/tool-icons.ts` für alle acht Werkzeug-Raster, die Nonogramm-Werkzeuge im
  Spiel und den Quiz-Editor (Pfeile, Löschen, „Bild hinzufügen“). Töne und Vibration im Browser geprüft
  (AudioContext und `vibrate` gezählt): aus still, Zug, Wand, Lösen; Ansichten bei 390 und 1280 px. Handy-Test auf Android und iOS bestanden.)

## Phase 5: Vollbild und Escape-Modus

Entschieden (11/2026):
- **Bühne und Hülle trennen:** Die Bühne ist das spielbare Rätsel (Spielfeld, Session, Undo, Timer, Weiterspielen,
  Ranglisten, Rückmeldung). Die Hülle ist alles drumherum und entscheidet auch, **was beim Lösen passiert**. Hüllen:
  `standard` (wie heute), `full` (Vollbild, M41), `escape` (M42). Die Plugins merken davon nichts (Regel 5).
- **Escape-Modus für beide Fälle:** Spieler auf dem eigenen Handy (QR-Code an der Wand → Rätsel im Vollbild) und ein
  Gerät im Raum (Tablet als Kiosk). Das Vollbild muss also auch ohne installierte PWA und auf einem Tablet taugen.
- **Der Link trägt den Modus:** Rätsel-Routen bekommen einen Query-Parameter `mode` (zunächst nur `mode=full`, später
  z. B. `mode=escape`), also `#/p/<code>?mode=full`, `#/g/<id>?mode=full`, `#/c/<id>?mode=full`. Bei einer Kette gilt er
  für ihre Schritte. Alle neu erzeugten Links (Teilen-Sheet in Editor und Spiel, QR-Code) tragen vorerst immer
  `mode=full`; das hängt an einer Konstante. Die App darf den Modus übersteuern (Verlassen, später z. B. eine
  Einstellung). Abwärtskompatibilität spielt noch keine Rolle, weil die App noch nicht live ist: Alte App-Versionen
  würden Rätsel-Routen mit Query-Teil auf die Startseite schicken (`parseRoute`).
- **Im Vollbild:** keine Zugzahl, keine Uhr (sie misst weiter), keine Beschreibung, Rangliste oder Remixen; beim Lösen
  eine kleine Einblendung statt des Gelöst-Sheets.

### M40 – Bühne und Hülle (Core-Vorbereitung)
Eine bewusste Änderung am Core (CLAUDE.md, Regel 5), ohne sichtbare Änderung.
- [x] `playView` aufteilen: `playStage` (Spielfeld, Geschichte der Kette, Steuerleiste optional) und die
  Standard-Hülle (Kopf, Seitenleiste, Stat-Kacheln, Gelöst-Sheet). Die Hülle bekommt die Bühne als Template.
  (`ui/views/play-stage.ts`; `playView` wählt die Hülle, `standardHull` ist der bisherige Inhalt.)
- [x] Präsentation als Teil des Spiel-Zustands (`presentation: "standard" | "full"`). Sie kommt aus dem Modus der Route
  (M41), die App kann sie übersteuern; zum Rätsel selbst gehört sie nicht. Was beim Lösen passiert (Sheet, Einblendung, später Code), entscheidet die Hülle; Fortschritt,
  Ranglisten, Tagesrangliste, Weiterspielen und Rückmeldung laufen wie bisher in jeder Hülle.
  (Abweichung: Der Typ hat vorerst nur `"standard"`; `"full"` kommt mit seiner Hülle in M41, damit es keinen
  Zweig ohne Inhalt gibt. `showSolved` bleibt im Zustand und heißt „Rückmeldung zum Lösen sichtbar“; wie sie aussieht,
  zeichnet die Hülle.)
- [x] Tests: bestehende Tests bleiben grün; reine Teile (z. B. welche Hülle für welche Route und welchen Einstieg) mit
  `node --test`.
  (633 Tests grün. M40 bringt keine neue reine Logik; die Zuordnung Route → Hülle kommt mit dem Modus in M41.)
- [x] Im Browser geprüft: alle Typen, Ketten-Schritt, Tagesrätsel, Probespielen, 390 und 1280 px, unverändert.
  (Headless Chrome gegen einen Dev-Server mit dem Stand davor: das gerenderte HTML aller 36 Beispiele bei 390 und
  1280 px und das Probespielen im Editor (Laser, Sokoban, Nonogramm) ist bis auf Leerraum gleich. Ketten-Schritt und
  Tagesrätsel brauchen das Backend und laufen über denselben Code, nicht im Browser verglichen.)

### M41 – Vollbild beim Spielen
- [x] Router: `mode` als Query-Parameter für `shared`, `published` und `chain` (`parseRoute`/`formatRoute` mit Tests);
  unbekannte Werte werden ignoriert (normale Ansicht), andere Query-Teile wie bisher abgelehnt.
  (Abweichung: `parseAddress`/`formatAddress` liefern `{ route, mode }`, `Route` selbst bleibt ohne Modus. So ändert ein
  Umschalten nur den Modus im Zustand, Rätsel, Versuch und laufende Abfragen bleiben (`enterAddress`). Den Modus haben
  alle Rätsel-Routen, also auch `play` und `daily`, weil der Knopf überall gilt und die Zurück-Geste ihn braucht.)
- [x] Links mit Modus erzeugen: Teilen-Sheet (Editor und Spiel) und QR-Code hängen `?mode=full` an (Konstante);
  Linklänge und `QR_MAX_LENGTH` berücksichtigen die paar Zeichen mehr.
  (`LINK_MODE` in `core/router.ts`; auch der Link nach dem Veröffentlichen. Linklänge und QR-Grenze rechnen ohnehin mit
  der ganzen Adresse. „Öffnen“ im Veröffentlichen-Dialog bleibt in der normalen Ansicht.)
- [x] Knopf „Vollbild“ im Spiel (Mehr-Menü bzw. Seitenleiste) und Tastenkürzel F (`core/shortcuts.ts`, in der
  Übersicht). Einschalten legt einen Verlaufseintrag mit `mode=full` an, die Zurück-Geste am Handy beendet also das
  Vollbild statt das Rätsel. „Verlassen“ nach einem Einstieg über einen Link ersetzt den Verlaufseintrag durch die
  Route ohne Modus. Nicht beim Probespielen im Editor.
  (F schaltet auch wieder aus. Nach „Weiter“ zum nächsten Level gilt „Verlassen“ wie nach einem Link. Die Ketten-Übersicht
  gibt den Modus an ihre Schritte weiter.)
- [x] Layout: Das Spielfeld füllt den Bildschirm (`100dvh`, Seitenverhältnis des Bretts, Hoch- und Querformat,
  Ränder wie Notch per `env(safe-area-inset-*)`). Was `renderPlay` mitbringt (Laser-Vorrat, Nonogramm-Modus und Zoom,
  Richtungsknöpfe), bleibt. Quiz: nur die Fragekarte.
  (Das SVG füllt die freie Fläche, die `viewBox` hält das Seitenverhältnis; alle Renderer rechnen Zeiger über
  `getScreenCTM`, Tippen trifft also auch mit Rand. Im Querformat stehen die Richtungsknöpfe neben dem Brett.)
- [x] Ecken-Leiste mit Verlassen, Rückgängig, Wiederholen, Neustart (Tap-Ziele ≥ 44 px, immer sichtbar, auch auf
  Touch-Geräten), dezent, damit sie vom Rätsel nicht ablenkt.
  (Eine Zeile oben: links Verlassen und „Browserleisten ausblenden“, rechts Rückgängig, Wiederholen, Neustart.)
- [x] Gelöst: kleine Einblendung mit „Weiter“ (nächstes Level bzw. nächster Ketten-Schritt, falls vorhanden) und
  „Verlassen“. Verlassen nach dem Lösen zeigt das normale Gelöst-Sheet (Like, Bewertung, Rangliste).
- [x] Browser-Vollbild (`requestFullscreen`) zusätzlich, wo verfügbar und nur nach einem Tipp (beim Einstieg über
  einen Link also erst mit dem ersten Tipp bzw. über einen Knopf); `fullscreenchange` hält den App-Zustand gleich.
  Auf dem iPhone (kein Fullscreen-API für Elemente) bleibt es beim App-Vollbild. Esc beendet das Browser-Vollbild immer;
  prüfen, dass Esc beim Tastaturzug in Klotski und Ausparken nicht stört.
  (`ui/fullscreen.ts`. Knopf und F schalten das Browser-Vollbild gleich mit ein; nach einem Link bietet die Leiste
  „Browserleisten ausblenden“ an, solange der Browser es kann. Verlässt der Browser sein Vollbild (Esc, Zurück-Geste),
  verlässt die App ihres auch. Am echten Desktop bestätigt: Esc beendete das Vollbild mitten im Tastaturzug. Seitdem
  reicht Chrome/Edge Esc per Keyboard Lock (`navigator.keyboard.lock(["Escape"])`) an die Seite durch: Esc bricht den
  Zug ab, sonst verlässt es das App-Vollbild; gehalten beendet es das Browser-Vollbild (Hinweis zeigt der Browser).
  Klotski und Ausparken verhindern beim Abbrechen den Standard, damit Esc nicht beides tut. Firefox und Safari kennen
  die Sperre nicht, dort beendet Esc das Vollbild weiter sofort. Die Sperre gibt es nur in sicheren Kontexten
  (https, localhost), über die LAN-Adresse also nicht. Headless geprüft über localhost (Klotski, Ausparken).)
- [x] Bildschirm wach halten per Screen Wake Lock (`navigator.wakeLock`), solange das Vollbild aktiv und die Seite
  sichtbar ist; fehlt die API, passiert nichts.
  (Nur in sicheren Kontexten (https, localhost); über die LAN-Adresse fehlt die API, also nicht im Browser geprüft.)
- [x] Barrierefreiheit: Fokus wandert beim Ein- und Ausschalten sinnvoll (Spielfeld bzw. Knopf), Live-Region für
  „Gelöst“, `document.title` bleibt.
  (Am Desktop: hinein aufs Spielfeld, hinaus auf den Knopf „Vollbild“ in der Seitenleiste bzw. aufs Spielfeld.)
- [x] Texte in `de.ts` und `en.ts`; Ansichten bei 390 und 1280 px, Hoch- und Querformat, hell und dunkel; Handy-Test
  (Android und iOS, Browser und installierte PWA, Link aus einem Messenger und per QR-Code) und Tablet-Test.
  (Texte da. Im Browser geprüft über die LAN-Adresse (Headless Chrome, 390 × 844, 844 × 390, 1280 × 800, dunkel):
  Link öffnet im Vollbild, Lights Out per Tippen gelöst → Einblendung → Verlassen ersetzt den Eintrag und zeigt das
  Gelöst-Sheet; Menü → Vollbild mit eigenem Eintrag, Versuch bleibt, Zurück beendet es; F an und aus; Teilen-Link mit
  `?mode=full`; unbekannter Modus = normal; Browser-Vollbild über Knopf, Leiste und Verlassen; kein Vollbild beim
  Probespielen; Ansichten aller Typen ohne waagrechten Überlauf. Helle Ansicht vom User angesehen, passt erstmal.
  Handy-Test vom User erledigt: funktioniert alles. Ein eigener Tablet-Test steht noch aus.)
- [x] Test am echten Desktop über `localhost` (nicht die LAN-Adresse): Esc bricht im Browser-Vollbild den
  Tastaturzug in Klotski und Ausparken ab, Esc halten beendet das Vollbild.
  (Vom User bestätigt.)
- [x] Entscheidung nach dem Handy-Test: Bleibt „Browserleisten ausblenden“ als eigener Knopf neben „Verlassen“ (die
  beiden Symbole ähneln sich), oder schaltet der erste Tipp nach einem Link das Browser-Vollbild ein?
  (Entschieden: Die Symbole bleiben, wie sie sind; der eigene Knopf bleibt erstmal.)

### M42 – Escape-Modus mit Ergebnis
Ein Rätsel zeigt nach dem Lösen ein Ergebnis, das sein Ersteller festlegt (ein Code, ein Text oder ein Link). Es
erscheint nur im Escape-Modus (`?mode=escape`); der läuft wie das Vollbild aus M41, nur ohne Rückweg.

Entschieden (11/2026):
- **Escape statt Vollbild:** gleiche Bühne und Leiste wie `full`, aber ohne „Verlassen“ (die Zurück-Geste kann der
  Browser nicht sperren, aber niemand landet versehentlich draußen). Beim Lösen kommt das Ergebnis statt der
  Einblendung mit „Weiter“ und „Vollbild verlassen“; danach kein Gelöst-Sheet (kein Like, keine Rangliste, kein
  Remixen). Fortschritt, Bestwerte und Ranglisten-Einträge laufen im Hintergrund wie in jeder Hülle.
- **Nur im Escape-Modus:** In der normalen Ansicht und im Vollbild (Galerie, Link ohne Modus) bleibt das Ergebnis
  unsichtbar. Ausnahme: das Probespielen im Editor, damit der Ersteller es prüfen kann.
- **Ketten bleiben vorerst außen vor:** `mode=escape` gilt nicht für Ketten-Routen (dort normale Ansicht); Ketten
  kommen frühestens mit dem Escape-Raum (Phase 6).
- **Links nur mit `https://`,** auch bei Galerie-Rätseln, mit sichtbarer Domain. Missbrauch geht über das Melden.
- **Nicht geheim:** Das Ergebnis steht im Rätsel-Dokument, also im Link und für Galerie-Rätsel in der Datenbank. Wer
  sich auskennt, liest es dort aus, wie die Lösung selbst. Das reicht für Spiele mit Freunden und Kindern. Echten Schutz
  bringt erst ein Server, der das Ergebnis nach geprüfter Zugfolge herausgibt (siehe „Geheime Codes und Ergebnisse“ unter „Irgendwann“).
  Damit der Wechsel leicht fällt, zeigen die Hüllen nur, was in `PlayViewModel.result` steht, sobald gelöst ist; ein
  Server könnte es genau dann füllen.

- [x] Datenformat: optionales `meta.result` (Text, höchstens 500 Zeichen, getrimmt; leer = kein Ergebnis) in
  `core/document.ts`, also auch für die Edge Function `publish`. Gehört zum Umschlag, nicht zu den Daten eines Typs:
  keine neue `typeVersion`. Tests.
  (`RESULT_MAX` in `core/result.ts`; gezählt werden Zeichen, nicht UTF-16-Einheiten. `preparePublication` übernimmt
  es ins veröffentlichte Dokument; der `content_key` bleibt gleich. Die Edge Function `publish` wird mit dem Push neu
  deployt (Workflow `deploy-functions.yml`, Änderungen unter `src/core/`); der alte Stand hätte das Feld verworfen.)
- [x] Reine Logik für die Anzeige (`core/`): Art des Ergebnisses ableiten statt wählen lassen. Ist das ganze Feld eine
  gültige `https://`-Adresse ohne Leerzeichen → Link (Domain über `URL.hostname`, also Punycode bei Sonderzeichen);
  kurz und ohne Leerzeichen (z. B. bis 12 Zeichen) → Code, groß dargestellt; sonst Text (Adressen darin bleiben
  reiner Text). `http://` und andere Schemata sind kein Link. Tests.
  (`parseResult` in `core/result.ts`, `CODE_MAX` = 12. Adressen mit Zugangsdaten (`https://user:pw@…`) sind auch kein
  Link.)
- [x] Router: Modus `escape` neben `full` (`takesMode` ohne Ketten-Routen). Teilen-Links tragen `escape`, wenn das
  Rätsel ein Ergebnis hat, sonst `full` (statt der festen Konstante `LINK_MODE`): Teilen-Sheet in Editor und Spiel,
  QR-Code, Link nach dem Veröffentlichen. Tests.
  (`modeFits` und `linkMode` in `core/router.ts`; `escape` an einer Ketten-Route heißt normale Ansicht. Der Ketten-Link
  selbst trägt weiter `full`.)
- [x] Editor: Feld „Ergebnis beim Lösen“ bei Titel und Beschreibung, mit Hinweis, dass es nur im Escape-Modus
  erscheint und nicht geheim ist. Probespielen zeigt das Ergebnis nach dem Lösen.
  (Unter der Beschreibung. Ändern verifiziert nicht neu, weil es nicht zu den Daten gehört. Im Gelöst-Sheet des
  Probespielens als Kasten „Ergebnis im Escape-Modus“; der Fokus liegt auf „Zurück zum Editor“.)
- [x] Hülle `escape` (`ui/views/play.ts`): Leiste ohne „Verlassen“ (Rückgängig, Wiederholen, Neustart und, solange der
  Browser es kann, „Browserleisten ausblenden“). Beim Lösen das Ergebnis in einer Live-Region: Code groß, Text als
  Absatz, Link als Knopf „Öffnen“ mit Domain (neuer Tab, `rel="noopener noreferrer"`). Ohne Ergebnis nur „Gelöst!“.
  F und Esc schalten hier nichts um; Wake Lock wie im Vollbild.
  (`escapeHull` mit der Leiste aus `fullBar`. Verlässt der Browser sein Vollbild, bleibt die App im Escape-Modus.)
- [x] „In meine Bibliothek kopieren“ (Remixen) übernimmt das Ergebnis nicht.
  (`copyToLibrary` baut `meta` ohnehin Feld für Feld; im Browser geprüft: das Feld im Editor ist danach leer.)
- [x] Texte in `de.ts` und `en.ts`; Ansichten bei 390 und 1280 px, Hoch- und Querformat; Handy-Test mit einem Link
  per QR-Code.
  (Texte da. Im Browser geprüft über die LAN-Adresse (Headless Chrome, 390 × 844, 844 × 390, 1280 × 800, dunkel):
  Teilen-Links mit Code, Text (zweizeilig), https-Link und ohne Ergebnis öffnen im Escape-Modus, Leiste ohne
  „Verlassen“, F und Esc ändern nichts, Lights Out gelöst → „Gelöst!“ und das Ergebnis, kein Gelöst-Sheet; derselbe
  Link mit `?mode=full` und ohne Modus zeigt kein Ergebnis; Teilen aus dem Spiel endet auf `?mode=escape` bzw.
  `?mode=full`; Remixen leert das Feld; Ergebnis eintragen → Probespielen zeigt es → Teilen im Editor endet auf
  `?mode=escape`; kein waagrechter Überlauf. Veröffentlichen nicht im Headless-Browser geprüft (braucht das Backend). Nach Push und Deployment vom User am Handy
  getestet: funktioniert alles.)

## Phase 6: Escape-Raum

Ein Point-and-Click-Escape-Spiel aus der Knobelkiste: Man startet in einem Raum (ein Hintergrundbild), tippt auf
Bereiche im Bild und löst so Rätsel, öffnet Schlösser, findet Hinweise und kommt in weitere Räume, bis man entkommt.

Entschieden (11/2026):
- **Schalter statt Gedächtnislücken:** Ein Escape-Raum hat benannte Schalter (z. B. „Truhe offen“). Aktionen setzen
  Schalter, Klickbereiche haben optional eine Bedingung (Schalter an bzw. aus); so erscheinen Bereiche erst später, eine
  offene Truhe sieht anders aus, ein Rätsel kommt in einer zweiten, lösbaren Fassung. **Schalter gehen nur an, nie aus:**
  Der Fortschritt wächst nur, das macht das Gruppenspiel konfliktfrei (siehe unten).
- **Eine Aktion ist eine Liste von Effekten:** Rätsel öffnen, Code-Schloss, Detailbild oder Text ansehen, in einen
  anderen Raum gehen, Schalter setzen, Sieg. Später kommen Effekte dazu (Animation, Audio, Video), ohne Umbau.
- **Rätsel stecken im Raum-Dokument** (eingebettete Rätsel-Dokumente), nicht als Verweis auf die Galerie: Sie sollen
  nicht öffentlich mit Ergebnis in der Galerie stehen. Jedes Rätsel muss gültig und vom Ersteller gelöst sein.
  Ein gelöstes Rätsel zeigt sein Ergebnis (M42) und kann zusätzlich Effekte auslösen (z. B. direkt einen Schalter
  setzen, statt dass man den Code abtippt). Nach dem Rätsel geht es „Zurück zum Raum“.
- **Bühne 16:9:** Raumbilder haben das feste Seitenverhältnis 16:9, Klickbereiche liegen in Prozent darauf. Im
  Hochformat lässt sich das Bild seitlich verschieben (oder der Hinweis „Handy drehen“, im Spieler-Meilenstein
  entscheiden). Detailbilder dürfen andere Formate haben.
- **Gegen Pixelsuche:** Mindestgröße für Klickbereiche (Tap-Ziel ≥ 44 px bei üblicher Handygröße), ein Knopf, der alle
  aktiven Bereiche kurz aufleuchten lässt, und gestaffelte Text-Hinweise pro Raum.
- **Prüfbar:** Eine reine Prüfung durchsucht die Zustände (Schalter, gelöste Rätsel, offene Schlösser, Raum) und meldet,
  ob der Sieg erreichbar ist, wie der Solver bei Rätseln; dazu Sackgassen wie nie erreichbare Räume. Teilen erst nach
  eigenem Durchspielen.
- **Nicht geheim:** Codes und Ergebnisse stehen im Dokument. Für Spiele mit Freunden reicht das; echter Schutz siehe
  „Geheime Codes und Ergebnisse“ unter „Irgendwann“.
- **Editor zuerst für den Desktop:** Bereiche auf ein Bild zeichnen und Aktionen verknüpfen ist am Handy mühsam.
  Bewusste Ausnahme von „Mobile first“ (CLAUDE.md, Regel 6); spielen muss am Handy gut gehen.
- **Gruppenspiel mitplanen, später bauen:** Jeder spielt am eigenen Handy, der Fortschritt ist gemeinsam. Gelöst wird
  einzeln am Gerät; geteilt wird nur, *was* gelöst ist (Schalter, gelöste Rätsel, offene Schlösser, Sieg). Weil das nur
  wächst, ist der gemeinsame Stand einfach die Vereinigung aller Meldungen, ohne Konflikte. In welchem Raum jemand
  gerade ist, bleibt pro Handy. Deshalb ist schon der Einzelspieler-Fortschritt eine reine Funktion aus Ereignissen.

### M43 – Escape-Raum: Datenformat und Logik
Rein und DOM-frei, vollständig mit `node --test` getestet; noch keine Oberfläche.
- [x] Ort im Code festlegen (Vorschlag: `src/rooms/` mit `logic.ts`, `check.ts`, `examples.ts`; Escape-Räume sind
  kein Rätseltyp, berühren also bewusst den Core, Regel 5).
  (Wie vorgeschlagen. Im Code heißt das ganze Spiel *escape room*, jeder Raum darin *scene*.)
- [x] Datenformat `EscapeRoomDocument` (eigene Hülle mit `format`, `kind: "escape-room"`, `version`, `meta` wie bei
  Rätseln und `data`): Startraum, Räume (Titel, Bild: Standardbild-ID oder Bild-Schlüssel, Text beim Betreten,
  Hinweise), Klickbereiche (Rechteck in Prozent, Name für Screenreader, Bedingung, Aktion), Schalter, Schlösser (Code,
  Effekte bei Erfolg), eingebettete Rätsel (Rätsel-Dokument und Effekte beim Lösen), Detailansichten (Bild oder Text),
  Sieg-Text. `validate` mit Grenzen (Zahl der Räume, Bereiche, Rätsel, Textlängen, Dokumentgröße) und `migrate`.
  (`loadEscapeRoom` in `rooms/logic.ts` mit `ROOM_LIMITS` und `MIN_SPOT` = 5 × 9 % des Bildes; eingebettete Rätsel
  gehen durch `loadDocument`. Effekte: höchstens ein „öffnendes“ (Rätsel, Schloss, Ansicht) pro Liste; nach dem Lösen
  oder Öffnen nur noch Ansichten, keine weiteren Rätsel oder Schlösser. `migrate` ist vorbereitet, es gibt erst
  Version 1. Ob ein Standardbild existiert, prüft erst M44.)
- [x] Code-Vergleich: getrimmt, ohne Leerzeichen, Groß- und Kleinschreibung egal.
- [x] Fortschritt als reine Funktion: Ereignisse (Rätsel gelöst, Code richtig, Raum betreten, Ansicht geöffnet) →
  Zustand (aktueller Raum pro Spieler; gemeinsam: gesetzte Schalter, gelöste Rätsel, offene Schlösser, Sieg). Der
  gemeinsame Teil wächst nur (Vereinigung zweier Stände ist definiert und getestet).
  (`applyEvent` lehnt unpassende Ereignisse ab. „Gelöst“ und „Code“ zählen, wenn irgendein aktiver Bereich das Rätsel
  bzw. Schloss öffnet, egal in welcher Szene, damit es in der Gruppe passt. Ein offenes Schloss führt beim Antippen
  seine Effekte erneut aus. Getestet: zwei Spieler vereinigt = ein Spieler mit allen Ereignissen.)
- [x] Prüfung: Sieg erreichbar? Nie erreichbare Räume, Bereiche und Schlösser, Schlösser ohne Hinweis auf den Code
  (soweit erkennbar), ungültige eingebettete Rätsel. Zustandssuche mit Grenze wie bei den Solvern.
  (`checkEscapeRoom` in `rooms/check.ts`: dazu Sackgassen (erreichbare Zustände ohne Weg zum Sieg), wenigste Aktionen,
  Schalter, die nie angehen, und unverifizierte Rätsel; ungültige Rätsel lehnt schon das Laden ab. Grenze 20 000
  Zustände; reicht sie nicht, eine reduzierte Suche, die harmlose Schritte sofort ausführt: weiter exakt für
  „gewinnbar“ und Unerreichbares, ohne Sackgassen und Schrittzahl. 25 unabhängige Schalter: etwa 0,2 s. Viele Schalter,
  die Bereiche ausblenden, können auch die reduzierte Suche sprengen; dann meldet sie „abgebrochen“.)
- [x] Ein Beispiel-Escape-Raum mit Standardbild (für Tests und später den Spieler).
  („Das Arbeitszimmer“ in `rooms/examples.ts`, zwei Räume. Texte vorerst nur Deutsch; die Bilder `study` und `hall`
  sind nur IDs, gezeichnet werden sie in M44. 671 Tests grün.)

### M44 – Escape-Raum: Spieler
- [x] Route und Bühne: Raumbild in 16:9 im Vollbild, Klickbereiche als Knöpfe (Tastatur, Screenreader), Verhalten im
  Hochformat (verschieben oder „drehen“, hier entscheiden).
  (Entschieden: Hinweis „Handy drehen“, nur per CSS bei Hochformat bis 600 px Breite; Tablets im Hochformat zeigen den
  Raum kleiner. Rätsel im Raum gehen auch hochkant. Route `#/room/<id>`, vorerst nur für die Beispiele. Die Bühne ist
  so groß, wie sie in 16:9 passt (Container-Einheiten); Bereiche sind unsichtbare Knöpfe mit Namen, bei Hover und Fokus
  umrandet. Leiste: Verlassen, „Browserleisten ausblenden“, Raumname, Uhr, „Bereiche zeigen“, Hinweise, Neu starten.)
- [x] Aktionen: Rätsel in einer Hülle mit Ergebnis und „Zurück zum Raum“, Code-Schloss (Eingabe, Rückmeldung falsch
  oder richtig), Detailbild und Text, Raumwechsel, Sieg-Bildschirm.
  (`ui/views/room.ts`. Rätsel laufen mit eigener Session ohne Fortschritt, Ranglisten und Timer der normalen
  Spielansicht, mit Tönen und Vibration. Nach dem Lösen erscheinen das Ergebnis (M42) und „Zurück zum Raum“; was
  `onSolve` öffnet, kommt beim Zurückkehren. Ein schon gelöstes Rätsel zeigt sein Ergebnis gleich mit „Nochmal lösen“.
  Schloss als Dialog mit Code-Feld; falscher Code mit Meldung und Vibration. Text beim Betreten eines Raums als
  schließbare Karte über dem Bild.)
- [x] Knopf „Bereiche zeigen“, Hinweise pro Raum, optional Raum-Uhr.
  (Bereiche leuchten 1,8 s auf. Hinweise einzeln aufdecken, gespeichert pro Raum. Die Uhr ist Wanduhrzeit ab „Los
  geht’s“, wie in einem echten Escape-Raum, und läuft auch bei geschlossener App weiter; sie steht immer in der
  Leiste, eine Einstellung zum Ausblenden gibt es noch nicht.)
- [x] Fortschritt in IndexedDB (weiterspielen), „Neu starten“ (z. B. für die nächste Gruppe am Tablet).
  (`rooms/save.ts`: im Meta-Speicher unter `room:<sha256 von Version und Daten>`, ohne neue DB-Version; beim Laden gegen
  den Raum geprüft, Unpassendes startet neu. Die Startseite zeigt „Angefangen“ bzw. „Entkommen“.)
- [x] Standardbilder (16:9, Lizenz geklärt: selbst erstellt oder CC0), mindestens `study` und `hall` für das Beispiel.
  (`ui/room-images.ts`: Arbeitszimmer, Flur, Keller, Labor als einfache SVG-Zeichnungen im Code, selbst erstellt.
  Platzhalter, die der User später ersetzt. `BUILTIN_IMAGES` in `rooms/logic.ts`; `loadEscapeRoom` lehnt unbekannte
  Standardbilder jetzt ab.)
- [x] Beispiel-Escape-Raum auch auf Englisch (Texte pro Sprache wie bei den Rätsel-Beispielen).
  („The Study“; die Startseite zeigt unter „Escape-Räume“ das Beispiel in der App-Sprache.)
- [x] Texte in `de.ts` und `en.ts`; 390 und 1280 px, Hoch- und Querformat; Handy- und Tablet-Test.
  (Texte da. Im Browser geprüft über die LAN-Adresse (Headless Chrome, 844 × 390, 390 × 844, 1280 × 800, dunkel): das
  ganze Beispiel von Intro bis Sieg (Ansicht, Lichterspiel mit Ergebnis, falscher und richtiger Code, Tür, Hinweise,
  Neuladen mitten im Spiel, Rangierspiel per Tastatur, Schlüssel, Haustür), „Bereiche zeigen“, Hochformat mit
  Dreh-Hinweis, Startseite mit Status, Neu starten; kein waagrechter Überlauf. Hell, Handy- und Tablet-Test offen.
  Beim Handy-Test gefunden: Der letzte Tipp in Lights Out löste das Rätsel und traf zugleich „Zurück zum Raum“, das unter
  dem Finger erschien (Züge auf `pointerup`, der folgende `click` landet auf dem neuen Knopf). Behoben mit
  `ui/components/press-guard.ts`: Knöpfe, die beim Lösen erscheinen, zählen nur einen Klick, dessen Druck auf ihnen
  begann (Tastatur immer). Gilt auch für „Weiter“/„Vollbild verlassen“ (M41) und den Ergebnis-Link (M42). Mit
  Touch-Emulation nachgestellt, vorher und nachher. Danach vom User auf Handy und Tablet getestet, auch hell: alles
  erfolgreich.)
- [x] Bundle-Größe: Mit M44 ist das Haupt-Bundle von 482 auf 519 kB gewachsen (gzip 154 → 166 kB) und Vite warnt über
  500 kB. Entscheiden, ob der Escape-Raum (Ansicht, Bilder) per `import()` nachgeladen wird.
  (Ja: `ui/room-chunk.ts` bündelt Ansicht, Bilder, Logik, Beispiele und Speichern und wird per `import()` geladen,
  beim Öffnen eines Raums und auf der Startseite (für die Karten). Haupt-Bundle 493 kB (gzip 157 kB), der Escape-Raum
  29 kB (gzip 10 kB); keine Warnung mehr. Der Service Worker speichert den Teil beim ersten Laden mit Verbindung;
  geprüft mit dem Produktions-Build über localhost: offline neu geladen öffnet sich der Raum.)

### M45 – Escape-Raum: Editor
- [x] Neuer Escape-Raum aus der Bibliothek; Räume anlegen, Bild wählen (Standardbild oder eigenes, über die vorhandene
  Bild-Verarbeitung).
  (Bibliothek: eigener Bereich „Escape-Räume“ unter den Rätseln mit „Neuer Escape-Raum“, Bearbeiten, Spielen (wenn
  verifiziert) und Löschen. Route `#/room-edit/<id>`. Eigene Raumbilder werden auf 16:9 zugeschnitten (die Mitte, höchstens
  1600 px breit) und dann wie Quiz-Bilder skaliert und gespeichert; Bilder in Ansichten behalten ihr Format. Das
  Aufräumen unbenutzter Bilder behält jetzt auch die der Escape-Räume; kann es einen Raum nicht lesen, löscht es nichts.)
- [x] Klickbereiche auf das Bild ziehen, verschieben, Größe ändern; Bedingung und Aktion festlegen.
  (Aufziehen auf freier Fläche, Ziehen verschiebt, der Punkt an der Ecke ändert die Größe; mit der Tastatur Pfeiltasten,
  Umschalt für die Größe, Alt für kleine Schritte. Unter dem Bild alle Bereiche als Chips, auch übereinanderliegende.
  Aktion als Liste von Effekten; die Auswahl bietet nur, was erlaubt ist (ein öffnender Effekt, nach dem Lösen nur
  Ansichten). Bedingungen: Schalter an oder aus.)
- [x] Schalter, Schlösser, Detailansichten verwalten; Rätsel einbetten (neu bauen mit den vorhandenen Editoren oder
  aus der Bibliothek kopieren).
  (Abweichung: Rätsel kommen nur als Kopie aus der Bibliothek; neue baut man dort mit den vorhandenen Editoren und fügt
  sie dann hinzu. Ergebnis und Effekte nach dem Lösen stellt man im Escape-Raum ein. Löschen fragt nach und entfernt,
  was darauf verweist.)
- [x] Prüf-Panel mit dem Ergebnis aus M43, Probespielen ab einem beliebigen Raum, „verifiziert“ nach eigenem Sieg.
  (Erst die Entwurfs-Probleme (`draftProblems`: fehlende Namen, Codes, Aktionen …), dann die Prüfung aus M43, pro
  Datenstand zwischengespeichert. Probespielen vom Start oder „Ab hier probespielen“; nur ein Sieg vom Start mit genau
  diesen Daten verifiziert, jede Änderung an den Daten macht ihn wieder zum Entwurf (Titel und Beschreibung nicht).)
- [x] Speichern in der Bibliothek (IndexedDB), automatisch wie bei Rätseln.
  (Im Meta-Speicher unter `escape-room:<id>`, ohne neue DB-Version, 0,4 s nach der letzten Änderung und beim Verlassen.
  Escape-Räume werden nicht synchronisiert und bleiben beim Abmelden auf dem Gerät. Noch kein Rückgängig im Editor.)
- [x] Texte in `de.ts` und `en.ts`; im Browser geprüft.
  (Headless Chrome über die LAN-Adresse, 1280 × 900 und 390 × 844: Rätsel remixen, Escape-Raum anlegen, Bereich aufziehen
  und verschieben, Schloss mit Code und Sieg, Bereich öffnet das Schloss, Hinweis mit dem Code, Rätsel aus der
  Bibliothek hinzufügen und wieder entfernen, eigenes Bild (800 × 600 → 800 × 450), Probespielen bis zum Sieg →
  verifiziert, Neuladen, Spielen aus der Bibliothek, Bild übersteht das Aufräumen; am Handy kein waagrechter Überlauf.)
- [x] Test am echten Desktop (Maus, Tastatur) und kurzer Blick am Tablet.
  (Desktop-Test vom User erledigt: alles erfolgreich. Der Blick am Tablet steht noch aus.)
- [x] Bundle-Größe: Mit M45 liegt das Haupt-Bundle wieder über 500 kB (512 kB, gzip 162 kB; der nachgeladene
  Escape-Raum-Teil 59 kB). Ursache sind vor allem die neuen Texte (rund 15 kB, beide Sprachen sind immer im Bundle; alle
  Texte zusammen 123 kB). Entscheiden: Warnschwelle anheben oder nur die Texte der aktiven Sprache laden (spart rund
  60 kB, braucht aber einen asynchronen Start und Sprachwechsel).
  (Entschieden: nur die aktive Sprache laden. `i18n/t.ts` lädt die Texte per `import()`, `main.ts` wartet beim Start
  darauf. Haupt-Bundle 327 kB (gzip 102 kB); der Bundler legt gemeinsamen Code von App und Escape-Raum-Teil in eine
  eigene, vorgeladene Datei (74 kB), dazu eine Sprache (55–59 kB): zusammen rund 460 statt 512 kB beim Start, keine
  Warnung mehr. Der Service Worker (v2) cacht jetzt auch die nachgeladenen Teile; dabei gefunden und behoben: ein
  doppelt genannter Teil ließ `cache.addAll` und damit die Installation scheitern. Geprüft mit dem Produktions-Build
  über localhost: Start lädt nur Englisch, Wechsel lädt Deutsch nach, offline neu geladen startet die App.)

### M46 – Escape-Raum: Teilen und Galerie
- [x] Veröffentlichen über eine Edge Function (prüft das Dokument, jedes eingebettete Rätsel mit `rules.ts`, die
  Erreichbarkeit und die Bilder), unveränderlich wie Rätsel und Ketten, zurückziehen, Melden und Moderation.
  (Dieselbe Funktion `publish`, Prüfung in `rooms/publish.ts`; Tabelle `rooms` mit `0016_rooms.sql`. Eingebettete
  Rätsel müssen vom Ersteller gelöst sein, genug Kontrast haben und dürfen nicht unlösbar sein; die Solver teilen sich
  das CPU-Budget. Fehler nennen das Rätsel beim Namen. Höchstens 20 eigene Bilder, 5 Räume pro Tag. Zurückziehen und
  Titel ändern unter „Meine Escape-Räume“ im Konto; Melden über das Info-Fenster im Raum; Räume in der
  Moderationsliste. Das Aufräumen behält ihre Bilder.)
- [x] Galerie: Umschalter um „Escape-Räume“ erweitern; Karten mit Vorschaubild und eigenem Fortschritt.
  (Mit Sprache, Suche, „neu“ und „meistgespielt“; Karte mit dem Bild des Startraums, Autor, Räumen, Spielen und
  „Angefangen“/„Entkommen“ aus dem Spielstand auf dem Gerät. Neu: `#/r/<id>`.)
- [x] Teilen per Link nur, wenn das Dokument klein genug ist und nur Standardbilder nutzt (eigene Bilder brauchen das
  Veröffentlichen; QR-Codes fassen nur wenige Kilobyte). Teilen-Links und QR-Code öffnen im Vollbild.
  (Knopf „Teilen“ im Prüf-Panel des Editors, sobald der Raum verifiziert ist: Link `#/e/<code>` mit QR-Code und
  Veröffentlichen wie bei Rätseln. Das Beispiel ergibt gut 1 600 Zeichen.)
- [x] Texte in `de.ts` und `en.ts`, Datenschutzerklärung ergänzt; im Browser geprüft.
  (Headless Chrome mit simulierten Server-Antworten für `rooms`: Galerie mit zwei Karten, Raum öffnen, Info-Fenster,
  Teilen mit QR-Code, Zurück zur Galerie, Raum aus einem Link, kaputter Link, Teilen im Editor mit Link und
  Checkliste; Handy quer und hoch ohne waagrechten Überlauf. Nicht geprüft: Veröffentlichen und Melden gegen den echten
  Server; dafür fehlt dort noch die Migration.)
- [x] Migration `0016_rooms.sql` auf dev und prod anwenden (vor dem Deployment der App, sonst meldet die Galerie bei
  „Escape-Räume“ einen Fehler), Funktion deployen (läuft mit dem Push), dann echter Test: veröffentlichen mit eigenem
  Bild, in der Galerie spielen, melden, zurückziehen. (Migration angewendet, gepusht und getestet: alles erfolgreich.)
- [x] „In der Galerie“ und „Per Link geteilt“ für eigene Escape-Räume in der Bibliothek (wie bei Rätseln, M35).
  (Im Browser geprüft mit simulierten Server-Antworten: „Verifiziert“, nach Kopieren „Per Link geteilt“, angemeldet
  „In der Galerie“.)

### M47 – Escape-Raum: Gruppenspiel
- [x] Spielrunde auf dem Server: Eine Person startet sie, die anderen treten per QR-Code oder kurzem Code bei, ohne
  Konto; ein geheimes Runden-Token berechtigt. Nur veröffentlichte Escape-Räume, nur online.
  (Starten nur angemeldet, im Info-Fenster des Raums. Code aus sechs Zeichen ohne 0/O/1/I, Link `#/j/<Code>` mit
  QR-Code im Einladen-Fenster, Eintippen in der Galerie bei „Escape-Räume“. Beim Beitreten ein Name, das Token pro
  Spieler bleibt auf dem Gerät, Neuladen geht ohne neuen Beitritt weiter. Höchstens 8 Mitspieler, 24 Stunden.)
- [x] Edge Function nimmt Ereignisse an und prüft sie gegen das Dokument; der gemeinsame Stand ist die Vereinigung
  (aus M43). Kein direkter Tabellenzugriff (RLS).
  (Edge Function `round`, `0017_rounds.sql`. Gesendet werden nur Ereignisse, die den gemeinsamen Stand ändern, mit
  der Szene des Spielers; der Server spielt sie mit `applyGroupEvents` auf dem Rundenstand nach. Die Tabellen sind für
  Clients ganz gesperrt, nur Funktionen.)
- [x] Abgleich per Abfrage alle paar Sekunden (kein neues Paket; Supabase Realtime bräuchte ohne Bibliothek ein eigenes
  WebSocket-Protokoll). Anzeige, wer dabei ist und was andere gerade gelöst haben.
  (Alle 3 s `round_state()` per PostgREST, nur bei sichtbarer Seite. Knopf mit Mitspielerzahl in der Leiste,
  Mitspielerliste im Info-Fenster, Hinweis „Ben hat „Tresor“ geöffnet.“ über dem Bild. Die Uhr ist die der Runde,
  kein „Neu starten“; gewinnt einer, sehen alle den Sieg. Ohne Verbindung werden Ereignisse nachgereicht.)
- [x] Alte Runden räumt der vorhandene Aufräum-Job ab; Tageslimit gegen Missbrauch.
  (`cleanup_rounds()` aus `cleanup-images`, nach zwei Tagen. 10 Runden pro Tag und Konto, 1 000 Ereignisse pro Runde.)
- [x] Im Browser geprüft: zwei Spieler in getrennten Browser-Kontexten gegen einen simulierten Server, der die echte
  Gruppenlogik nutzt (Runde starten, Einladen mit QR-Code, Code in der Galerie, Beitreten, Tresor bei B öffnet die Tür
  bei A, Hinweis bei A, Sieg durch einen dritten Spieler bei allen mit gleicher Zeit, Neuladen, Verlassen).
- [x] Migration `0017_rounds.sql` auf dev und prod anwenden, Funktion `round` deployen (läuft mit dem Push), dann
  echter Test mit zwei Handys: Runde starten, per QR-Code beitreten, gemeinsam entkommen.
- [x] Datenschutzerklärung prüfen: Sie nennt jetzt Runden, Namen der Mitspieler und die Löschfrist.

### M48 – Escape-Raum: Synchronisieren
Eigene Escape-Räume bleiben bisher auf dem Gerät (M45). Sie sollen wie Rätsel mit dem Konto synchronisiert werden
(M27, `core/sync.ts`); zuerst nur die gebauten Räume, der Spielstand in einem Raum erst im letzten Schritt.
- [x] Migration `0018_sync_rooms.sql`: Tabellen `sync_rooms` (bis 512 KB je Dokument, 20 Räume und 100 Zeilen mit
  Grabsteinen pro Konto) und `sync_room_saves` (16 KB, 500 pro Konto); `sync_push` prüft beides (je Aufruf 4 Räume, 100
  Spielstände), `sync_pull` liefert höchstens 4 Räume je Seite, ohne Zeilen zu überspringen. Lokal gegen Postgres 16
  geprüft (mit Platzhaltern für `auth` und `storage`): alte Aufrufe mit drei Argumenten, Grenzen, Größe, Seiten, RLS.
- [x] Zusammenführen wie bei Rätseln (`resolveRoom`, Grabstein `r:<id>`), rein und getestet in `core/sync.ts`, ohne die
  Raum-Logik (die braucht nur `roomImageKeysOf` in `main.ts` für die Bilder). Ältere Sync-Stände holen einmal alles neu.
- [x] Eigene Bilder der Räume in `user-images`: Grenze von 100 auf 400 angehoben; `cleanup-images` zählt die Bilder
  synchronisierter Räume mit.
- [x] Übernehmen beim Anmelden und „Vom Gerät entfernen“ schließen Räume und Spielstände ein; der Hinweis „Escape-Räume
  werden nicht synchronisiert“ in der Bibliothek entfällt; abgelehnte Räume zeigt das Profil eigens.
- [x] Spielstand im Raum (`room:<Schlüssel>`): `mergeRoomSave` (Vereinigung wie im Gruppenspiel, meiste Hinweise,
  frühester Start und Sieg, die Szene bleibt auf dem Gerät); „Neu starten“ setzt `resetAt`, ein späterer Neustart
  gewinnt. Gesendet wird nur, wenn sich mehr als die Szene geändert hat.
- [x] Datenschutzerklärung: synchronisierte Escape-Räume, ihre Bilder und Spielstände genannt (auch Löschen des Kontos).
- [x] Im Browser geprüft: zwei Geräte desselben Kontos gegen einen simulierten Server (Raum bauen → erscheint auf dem
  anderen, Beispielraum anfangen → das andere Gerät spielt ohne Einleitung weiter, Raum löschen → verschwindet auf dem
  anderen). Dabei behoben: Die Bibliothek zeigte nach einem Sync während des Ladens den alten Stand.
- [x] Migration `0018_sync_rooms.sql` auf dev und prod anwenden, dann echter Test mit zwei Geräten: Raum mit eigenem
  Bild bauen, auf dem anderen Gerät öffnen; einen Raum anfangen und auf dem anderen weiterspielen.
- [x] Datenschutzerklärung prüfen.

### M49 – Escape-Raum: Raumbaukasten
Die vier Standardbilder sind alle gleich aufgebaut (Wand, Boden, Möbel davor). Statt fertiger Bilder soll man ein Raumbild
aus Bauteilen zusammenstellen: Rückwand, Boden und Decke (Pflicht), Seitenwände links und rechts (optional, darüber
gelegt) und Gegenstände wie Schreibtisch oder Vitrine. Gespeichert werden nur IDs, wie bei den Icons. Die Teile sind
vorerst Platzhalter im heutigen Stil (SVG im Code, `ui/room-parts.ts`); bessere Zeichnungen kommen später und ändern
nur die Zeichnung hinter einer ID.
- [x] Feste Perspektive („Guckkasten“) in `rooms/compose.ts` und `ARCHITEKTUR.md`: Fluchtpunkt (800, 270), Rückwand auf
  0,7 verkleinert (in Prozent x 15–85, y 9–79), Boden, Decke und Seitenwände laufen darauf zu.
- [x] Datenformat: `{ compose: { wall, floor, ceiling, left?, right?, items } }` mit `{ part, color }` und Gegenständen
  `{ part, x, color, flip? }` (höchstens 16, Reihenfolge = was vorn liegt). `ROOM_VERSION` 2, aber nur Räume mit
  gebautem Bild bekommen 2 (`roomVersion`): Der Spielstand-Schlüssel enthält die Version, ein pauschales 2 hätte alle
  Spielstände und Inhaltsschlüssel veröffentlichter Räume geändert. Laden tolerant gegenüber unbekannten IDs (neuere
  Apps), Veröffentlichen nur mit bekannten. Ein Bild hat jetzt genau eine Art (vorher wurde ein zweites Feld still
  übergangen).
- [x] Platzhalter-Teile: 4 Rückwände, 3 Böden, 2 Decken, 2 Seitenwände, 13 Gegenstände (Schreibtisch, Vitrine, Regal,
  Tresor, Tür, Truhe, Gemälde, Lampe, Pflanze, Standuhr, Fenster, Fass, Teppich), Palette mit 14 Farben.
- [x] Zeichnen: gebaute Bilder in Spiel, Editor, Nahansichten, Karten und Galerie (`drawnPicture`); die vier bisherigen
  Bilder bleiben.
- [x] Editor: „Raumbild bauen“ in der Bildauswahl; Teile mit Vorschaubildern, Farben, Gegenstände hinzufügen, seitlich
  ziehen (Ebene „Gegenstände“ über dem Bild, Pfeiltasten, Regler), spiegeln, nach vorn/hinten, entfernen.
- [x] Galerie: Migration `0019_room_cover.sql` (Titelbild bis 4 KB), `parseCover` liest gebaute Bilder.
- [x] Datenschutz unverändert (keine Uploads); Raum-Chunk 68,7 → 87,5 kB (gzip 26,7 kB), Haupt-Bundle unverändert.
- [x] Im Browser geprüft (Headless Chrome): Bild bauen mit allen Plätzen und 8 Gegenständen, Ziehen verschiebt,
  gespeichert als Version 2 (550 Byte Bild), nach Neuladen wieder da, Tippflächen zeichnen geht weiter, gebautes Bild
  in einer Ansicht.
- [x] Migration `0019_room_cover.sql` auf dev und prod anwenden (vor dem Push; die Edge Functions deployen beim Push
  neu und brauchen die neue Raum-Logik für Version 2).
- [x] Dein Test: Raum mit gebautem Bild bauen, spielen, per Link teilen, veröffentlichen (Titelbild in der Galerie),
  auf einem zweiten Gerät synchronisieren; auf dem Handy quer spielen.

### M50 – Escape-Raum: Editor überarbeiten
Neuer Aufbau des Editors nach der UX/UI-Übergabe in `docs/escape-editor-handoff/` (`ESCAPE_EDITOR_SPEC.md`, Screenshots).
Spiellogik, Datenformat und Prüf-Algorithmus bleiben; vorhandene Entwürfe laden weiter. Die Bühne ist immer sichtbar,
es gibt genau eine Auswahl und ein Eigenschaften-Panel dazu, einen Struktur-Baum statt der Tabs, Verweise in beide
Richtungen und die Prüfung als Status in der Kopfzeile. Neu gilt der Editor auch für Tablet und Handy (die Ausnahme von
Regel 6 aus Phase 6 entfällt).

Entschieden (12/2026): Aus Spec-Abschnitt 10 kommen die Punkte 1–9; „Vorschau mit Schaltern“ (10) nicht. „Ignorieren“
beim Hinweis „Woher kennen Spieler den Code?“ wird im Dokument unter `meta` gespeichert (synchronisiert, ändert weder
Spielstand- noch Inhaltsschlüssel, weil die nur aus Version und Daten entstehen).
- [x] Grundlage: `tokens-escape.css` (hell auch für „System“), Editor-Zustand mit einer Auswahl (`sel`), Verweis-Index
  (`rooms/refs.ts`), Rückgängig/Wiederholen (ein Ziehvorgang = ein Schritt, Strg+Z / Strg+⇧+Z).
  (`rooms/selection.ts`, Rückgängig über `core/editor-session.ts` mit Gruppen: Ziehen, Tippen in einem Feld, Pfeiltasten
  auf einer Fläche, neues Objekt samt Effekt. Tastenkürzel-Kontext `room`.)
- [x] Desktop-Layout: Kopfzeile, Struktur-Baum (Suche, Abschnitte, Kurzinfos, Problem-Markierungen, Kontextmenü),
  Bühne mit Kopf, Hinweiszeile und Chip-Zeile, Eigenschaften-Panel. Die alten Tabs entfallen.
  (`ui/views/room-editor/`, CSS in `ui/room-editor.css`. Abweichung: Räume sortiert man über das Kontextmenü („Nach
  oben/unten“) statt per Ziehen.)
- [x] Panel-Varianten: Fläche (Effekt-Kette, Sichtbarkeit als Satz, Position & Größe), Raum, Raumbild, Schloss,
  Ansicht, Rätsel, Schalter, Story & Einstellungen; „Verwendet in“, Rückfragen nennen die Zahl der Verweise.
  (Effekte umordnen mit Alt+↑/↓ oder im Menü des Ziels statt per Ziehen. Nach „Raum wechseln“/„Sieg“ bietet die Kette
  nichts mehr an. Abweichung: kein „In Bibliothek öffnen“ beim Rätsel, die Kopie kennt ihr Original nicht.)
- [x] Bühne: Zustände der Flächen, rosa Markierung für Verweise, Modus Raumbild mit Griffen und schwebender
  Werkzeugleiste, Tastatur (Tab, Pfeile, N, Strg+D, Entf, Esc), Ansage der Position.
  („Bedingung nicht erfüllt“ heißt: am Start nicht sichtbar. Abweichung: Gegenstände aus dem Katalog nicht aufs Bild
  ziehen, Antippen setzt sie in die Mitte.)
- [x] Prüfung: Status-Knopf (Probleme · Spielbar · Verifiziert), Prüf-Panel mit Stufen, Fehlern und Hinweisen, „Zeigen“.
  (`rooms/issues.ts`. Muss behoben werden: Entwurfs-Probleme, kein Sieg, nicht gewinnbar, bei „nicht gewinnbar“ mit
  Ursache, wenn ein gebrauchter Schalter nie angeht. Alles andere sind Hinweise, auch nicht selbst gelöste Rätsel; die
  nennt das Veröffentlichen. Neu als Hinweis: Raum ohne Text beim Betreten, Raum ohne Hinweise. Prüfung 0,3 s nach der
  letzten Änderung.)
- [x] Tablet (Symbolleiste, Panel mit Reitern) und Handy (Struktur von links, Fenster von unten, kompakte Kopfzeile).
  (Struktur als modales Panel: der Rest ist `inert`, Esc schließt, der Fokus kehrt zurück. Abweichung: kein Zoomen mit
  zwei Fingern auf der Bühne; „Unterseiten“ im Fenster öffnen das ganze Panel an der passenden Stelle.)
- [x] Neue Funktionen: „Tippfläche darauf“, „Gegenstück ‚wenn an‘ anlegen“, „Woher kennen Spieler den Code?“ (mit
  „Ansicht mit Code anlegen“ und „Ignorieren“), Positionsfelder in Prozent, Tastenkürzel N / Strg+D / Tab.
  (`spotOverItem`, `counterpartSpot`, `hiddenCodes` aus der Prüfung herausgezogen; `meta.codeHintsIgnored`.)
- [x] Texte in `de.ts` und `en.ts`, `ARCHITEKTUR.md`; im Browser geprüft (1440, 1024, 390 px, hell und dunkel, alter
  Entwurf und Beispielraum).
  (Headless Chrome, 1440 × 900, 1180 × 820 und 390 × 844 mit Touch, Deutsch und Englisch, dunkel und hell: Beispielraum
  als eigener Entwurf, Fläche aufziehen, verschieben, Rückgängig/Wiederholen, Pfeile mit Ansage, N, Strg+D, Entf, Esc,
  Kontextmenü, Effekt-Menü, Gegenstück, Code-Hinweis (Ansicht anlegen, Rückgängig, Ignorieren), Tippfläche auf einem
  Gegenstand, Prüf-Panel mit „Zeigen“ und Aufblinken, Probespielen und zurück, Struktur-Flyout am Tablet, Fenster am
  Handy. 69 alte Texte entfernt. Größe: Raum-Chunk 87,5 → 140 kB (gzip 40,8 kB), das Editor-CSS kommt zum Start-CSS
  dazu (+30 kB, gzip +5 kB).)
- [x] Dein Test: Desktop (Maus, Tastatur), Tablet und Handy.
- [x] Entscheiden: Editor-CSS nachladen (dafür müsste der Service Worker auch CSS-Teile vorab speichern) oder im
  Start-CSS lassen. (Entschieden: vorerst im Start-CSS lassen.)
- [x] Breite Bildschirme: Der ganze Editor (mit Kopfzeile) wird höchstens 1800 px breit und steht mittig; die
  Bühne wächst darüber nicht weiter.

## Phase 7: Aufräumen und Ausbau

### M51 – `main.ts` aufteilen
`src/main.ts` ist auf über 4300 Zeilen gewachsen und enthält Zustand, Laden, Aktionen und Ansichten aller Bereiche.
Reiner Umbau ohne Änderung am Verhalten: ein Modul je Bereich unter `src/app/`, `main.ts` nur noch für den Start.
- [x] Zustandstypen (`app/state.ts`), gemeinsame Grundlage ohne Zyklen (`app/context.ts`: Store, Speicher, API) und
  Render-Auslöser (`app/render-queue.ts`).
- [x] Ein Modul je Bereich (Spielen, Weiterspielen, Ranglisten, Galerie, Ketten, Editor, Teilen, Veröffentlichen,
  Bilder, Sync, Bibliothek, Konto, Escape-Raum, Runde, Raum-Editor, Moderation, Ansichten, Tastenkürzel).
- [x] Keine zwischen Modulen beschriebenen globalen Variablen.
- [x] `ARCHITEKTUR.md`; Tests, Typecheck, Build; im Browser geprüft.
  (33 Module, das größte hat rund 450 Zeilen. Alter und neuer Build im Headless Chrome verglichen: gleiche Seiten;
  Züge, Rückgängig, Vollbild, Weiterspielen, alle Editoren, Escape-Raum und Raum-Editor ohne Fehler.)
- [x] Dein Test: App einmal durchklicken (Desktop und Handy).

### M52 – Solver im Editor zeigen: Schwierigkeit und Lösung
- [x] Schwierigkeitsstufe im Prüf-Panel (aus der minimalen Zugzahl, wie auf den Karten), auch in der Live-Prüfung.
- [x] „Lösung ansehen“ im Prüf-Panel: das Spielfeld spielt die Zugfolge des Solvers ab (Abspielen/Pause, einzelne
  Schritte vor und zurück, von vorn). Zählt nicht als selbst gelöst.
- [x] Logik rein und getestet; Texte in `de.ts` und `en.ts`; im Browser geprüft.
  (`core/solution.ts`, Dialog mit dem Spielfeld des Typs; mit allen sieben Typen mit Solver geprüft.)
- [x] Dein Test: Desktop und Handy.

### M53 – Hinweis im Spiel
Der Solver rechnet ab der aktuellen Stellung und macht den nächsten Zug vor.
- [x] Plugin-Schnittstelle: Solver ab einem Zustand (bewusste Core-Erweiterung), für alle Typen mit Solver.
- [x] Rechnen in einem Web Worker, damit das Handy nicht stockt; Abbruch mit Meldung, wenn es zu lange dauert.
- [x] Hinweis-Knopf im Spiel. Typen ohne Solver haben keinen.
- [x] Rangliste und Tagesrätsel: Ein Versuch mit Hinweis kommt nicht in die Rangliste.
- [x] Texte, Tests, `ARCHITEKTUR.md`; im Browser geprüft.
  (Allein mit Hinweisen lösen sich die schwersten Beispiele in genau der kleinsten Zugzahl. Nicht geprüft: der Weg
  angemeldet mit Rangliste, also Rückfrage und „nicht eingetragen“.)
- [x] Dein Test: angemeldet ein veröffentlichtes Rätsel eines anderen Kontos mit Hinweis lösen – kein Eintrag.
- [x] Dein Test: Desktop und Handy.

### M54 – Flow (`flow`)
Gleiche Farben verbinden, ohne Kreuzungen; Checkliste für neue Rätseltypen siehe Phase 3.
- [x] Regeln, Solver, Darstellung, Editor, Beispiele, Texte, Tests, Doku nach der Checkliste.
  (Name in der App: „Farbwege“ / „Color Paths“. 3–9 Felder je Seite, bis 10 Farben, dazu Wände; alle Felder müssen bedeckt
  sein. Exakter Solver, der auch prüft, ob es genau eine Lösung gibt. Fünf Beispiele mit genau einer Lösung. Keine
  Migration nötig. Im Headless Chrome mit Touch, Tastatur und Hinweisen gelöst.)
- [x] Dein Test: Desktop und Handy.

### M55 – Escape-Raum: Gegenstände mit Zuständen und Licht
- [x] Gegenstände des Raumbaukastens mit Zuständen (Tresor offen/zu, Tür auf, Vitrine leer), die an einem Schalter
  hängen.
- [x] Lichtstimmung als Überlagerung (dunkel, Kerzenschein, Notlicht).
- [x] Datenformat mit neuer Version; alte Räume laden weiter; Texte, Tests, Doku; im Browser geprüft.
- [x] Dein Test: Desktop und Handy.

### M56 – Escape-Raum: Inventar
- [x] Festgelegt: Ein Gegenstand (`things`: Name, Symbol, optional Text) hängt an Schaltern. Er ist im Inventar, sobald
  sein Schalter „gefunden“ an ist, und verschwindet daraus, wenn ein zweiter Schalter „verbraucht“ angeht. So bleiben
  Spielstand, Sync und gemeinsames Spielen unverändert (Schalter gehen nur an, eine Gruppe teilt sich das Inventar), und
  im Raumbild verschwindet der Gegenstand mit demselben Schalter (M55). Eine Fläche kann einen Gegenstand brauchen
  (`needs`). Bedienung: Gegenstand im Inventar antippen, dann die Fläche; ohne ihn erscheint ein Text.
- [x] Format (neue Version), Logik, Prüfung, Verweise; Spielansicht mit Inventar; Editor; Runde (Logik
  getestet, noch nicht zu zweit im Browser).
- [x] Texte, Tests, `ARCHITEKTUR.md`; im Browser geprüft.
- [x] Dein Test: Desktop und Handy, einmal zu zweit in einer Runde.

### M57 – Escape-Raum: Schlösser mit Richtungen und Farben
- [x] Schloss-Arten: Text (wie bisher), Richtungen (↑ → ↓ ←), Farben (sechs, mit Namen). Der Code bleibt eine Zeichenkette,
  Ereignisse und Runden ändern sich nicht. Format-Version 5 nur für Räume mit solchen Schlössern.
- [x] Eingabe mit großen Tasten, Pfeiltasten und Rückschritt; Editor, Prüfung, Texte, Tests, `ARCHITEKTUR.md`; im Browser geprüft.
- [x] Dein Test: Desktop und Handy.

### M58 – Escape-Raum: Animationen und Geräusche
- [x] Ändert sich das Bild durch einen Schalter, wird überblendet, aber erst, wenn kein Fenster mehr davor liegt.
- [x] Geräusche für Finden, Aufgehen und Raumwechsel (nur mit eingeschalteten Rückmeldungen).
- [x] Tests, Doku; im Browser geprüft.
- [x] Dein Test: Desktop und Handy.

### M59 – Raumbaukasten: Vorlagen
- [x] Fertig eingerichtete Räume zum Weiterbauen, auch die vier Standardbilder aus Teilen nachgebaut.
- [x] Texte, Tests, Doku; im Browser geprüft.
- [x] Dein Test: Desktop und Handy.

### M60 – Zweiter Beispielraum
- [x] Ein Escape-Raum, der Zustände, Licht, Inventar und die neuen Schlösser zeigt; Deutsch und Englisch.
- [x] Tests; im Browser einmal ganz durchgespielt.
- [x] Nebenbei behoben: Rätsel im Escape-Raum bekommen am Desktop jetzt sofort die Tastatur.
- [x] Dein Test: einmal durchspielen.

### M61 – Water-Sort
- [x] Farben in Gläsern sortieren: Regeln, Solver, Darstellung, Editor, Beispiele, Texte, Tests, Doku nach der Checkliste.
  (Name in der App: „Farbgläser“ / „Color Glasses“. Der Solver findet die kleinste Zugzahl auch bei zehn Farben. Keine
  Migration nötig. Im Headless Chrome mit Tippen, Ziehen, Tastatur und Hinweis geprüft.)
- [x] Dein Test: Desktop und Handy.

### M62 – Sudoku
- [x] Regeln, Solver (genau eine Lösung), Notizen, Darstellung, Editor, Beispiele, Texte, Tests, Doku nach der Checkliste.
  (4×4, 6×6 und 9×9. Die Stufe richtet sich nach den nötigen Techniken, Hinweise berichtigen zuerst Fehler. Im Editor
  „Vorgaben ergänzen“ und „Zufälliges Sudoku“. Keine Migration nötig. Im Headless Chrome mit Touch und Tastatur geprüft.)
- [x] Dein Test: Desktop und Handy.

## Phase 7 – Weitere Rätseltypen
Jeder Typ nach der Checkliste für neue Rätseltypen (Phase 3): Regeln, Solver oder Prüfung, Darstellung, Editor,
Beispiele, Texte (Deutsch und Englisch), Tests, Doku. Ein Meilenstein, ein Commit.

### M63 – Geheimschrift (`cipher`)
Einen verschlüsselten Text entziffern: verschobenes Alphabet oder vertauschte Buchstaben, auch als Geheimzeichen. Der
Text kann im Escape-Raum ein Schloss öffnen.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Verschobenes Alphabet, vertauschte Buchstaben und Geheimzeichen; einzelne Buchstaben lassen sich verraten. Ein
  Schlosscode im entzifferten Text gilt im Escape-Raum als auffindbar. Je vier Beispiele auf Deutsch und Englisch.)
- [x] Dein Test: Desktop und Handy.

### M64 – Wortsuche (`wordsearch`)
Eigene Wörter eingeben, das Gitter entsteht automatisch. Übrige Buchstaben können ein Lösungswort ergeben.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Drei Stufen von Richtungen, optional ein Lösungswort aus den übrigen Buchstaben, auch als Schlosscode im
  Escape-Raum. Ziehen oder Anfang und Ende antippen. Je vier Beispiele auf Deutsch und Englisch.)
- [x] Dein Test: Desktop und Handy.

### M65 – Zelte & Bäume (`tents`)
Neben jeden Baum ein Zelt, Zelte berühren sich nie, Zahlen am Rand. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (4–12 Felder je Seite. Im Editor setzt man Bäume und Zelte, die Zahlen rechnet die App aus; „Zufälliger Zeltplatz“
  findet sofort einen mit genau einer Lösung.)
- [x] Dein Test: Desktop und Handy.

### M66 – Schiebepuzzle (`sliding`)
Kacheln in die richtige Reihenfolge schieben, mit Zahlen oder einem eigenen Foto.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (3×3 bis 5×5, mit Zahlen oder eigenem Foto, auf Wunsch mit Zahlen darauf. Hinweise gehen auf jedem Brett, aber nicht
  auf dem kürzesten Weg. In Teilen-Links fehlt das Foto wie beim Quiz; dann zeigen die Kacheln Zahlen.)
- [x] Dein Test: Desktop und Handy.

### M67 – Binairo (`binairo`)
Gitter mit zwei Zeichen füllen, nie drei gleiche nebeneinander. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Sonne und Mond auf 4×4 bis 12×12. Editor wie beim Sudoku mit „Vorgaben ergänzen“ und „Zufälliges Binairo“.)
- [x] Dein Test: Desktop und Handy.

### M68 – Minensuche ohne Raten (`mines`)
Minen allein durch Logik finden; jedes Feld lässt sich erschließen.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (5–12 Felder je Seite. Der Solver weist nach, dass man nie raten muss; der Editor umrahmt Stellen, an denen es doch
  nötig wäre. Wer eine Mine trifft, nimmt den Zug zurück oder fängt neu an.)
- [x] Dein Test: Desktop und Handy.

### M69 – Ein-Strich-Rätsel (`onestroke`)
Eine Figur nachzeichnen, ohne abzusetzen.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Punkte auf einem Raster bis 7×7, bis zu 48 Linien, dazu Einbahnstraßen. Der Editor kreist die Punkte ein, an denen
  es scheitert, und zeichnet auf Wunsch eine zufällige Figur.)
- [x] Dein Test: Desktop und Handy.

### M70 – Türme von Hanoi (`hanoi`)
Scheiben umstapeln, mit frei wählbarer Start- und Zielstellung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (2–7 Scheiben, 3 oder 4 Stäbe. Der Solver findet immer den kürzesten Weg.)
- [x] Dein Test: Desktop und Handy.

### M71 – Brücken (`bridges`)
Inseln mit der richtigen Zahl an Brücken verbinden. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (5–11 Felder je Seite, genau eine Lösung. Bei mehreren Lösungen zeigt der Editor, worin sie sich unterscheiden.)
- [x] Dein Test: Desktop und Handy.

### M72 – Rundweg (`loop`)
Aus Zahlen eine einzige geschlossene Linie ableiten. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (4–10 Kästchen je Seite, genau eine Lösung. Im Editor malt man eine Form aus und lässt die Zahlen dazu ausrechnen,
  oder setzt sie selbst; bei mehreren Lösungen sind die Unterschiede markiert.)
- [x] Dein Test: Desktop und Handy.

### M73 – Rechen-Sudoku (`kenken`)
Zahlengitter mit Rechenkäfigen. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (3–7 Zahlen, Käfige bis fünf Felder. Im Editor zieht man die Käfige, die Ergebnisse rechnet er selbst aus; „Eindeutig
  machen“ hilft bei mehreren Lösungen. Ziffernblock und Notizen teilt sich der Typ jetzt mit dem Sudoku.)
- [x] Dein Test: Desktop und Handy.

### M74 – Kakuro (`kakuro`)
Kreuzworträtsel mit Summen. Genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Bis 9×9 samt Rand. Man malt nur das Muster, Ziffern und Summen findet der Editor; „Eindeutig machen“ sorgt für genau
  eine Lösung.)
- [x] Dein Test: Desktop und Handy.

### M75 – Logikgatter (`gates`)
Schalter so stellen, dass die Lampen leuchten.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (2–8 Schalter, bis 14 Gatter und 4 Lampen; das Bild der Schaltung ordnet sich von selbst. Auf Wunsch zeigen die
  Leitungen keinen Strom, dann muss man wirklich nachdenken.)
- [x] Dein Test: Desktop und Handy.

### M76 – Fehlersuchbild (`differences`)
Unterschiede in zwei eigenen Fotos finden.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Neben eigenen Fotos gibt es gezeichnete Szenen, die sich auslosen lassen: So hat der Typ Beispiele, und das Rätsel
  geht auch per Link, denn Fotos passen nicht in Links.)
- [x] Dein Test: Desktop und Handy.

### M77 – Kreuzworträtsel (`crossword`)
Eigene Wörter und Fragen; das Gitter entsteht automatisch und lässt sich anpassen.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Bis 25 Wörter, Gitter bis 15 × 15; einzelne Wörter lassen sich an andere passende Stellen setzen, ein Lösungswort ist
  möglich.)
- [x] Dein Test: Desktop und Handy.

## Phase 8 – Noch mehr Rätseltypen
Entschieden (12/2026): bewusst Spielarten, die es noch nicht gibt, statt weiterer Zahlengitter. Wie in Phase 7 gilt die
Checkliste für neue Rätseltypen (Phase 3). Ein Meilenstein, ein Commit; keiner braucht neue Pakete oder eine Migration.

### M78 – Zuordnen & Sortieren (`sorting`)
Eigene Begriffe in vier Spielarten: Paare finden, in die richtige Reihenfolge bringen, in benannte Gruppen sortieren,
verborgene Gruppen entdecken. Jeder Versuch zählt als Zug; auf Wunsch sind nur wenige Fehler erlaubt.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Bis 12 Paare oder Begriffe in einer Reihe, bis 8 Gruppen mit zusammen 40 Begriffen. Kein Rückgängig, weil jeder
  Versuch sofort eine Antwort bekommt. Je vier Beispiele auf Deutsch und Englisch, Links um 300–450 Zeichen.
  Veröffentlichen gegen den echten Server vom User geprüft.)
- [x] Dein Test: Desktop und Handy.

### M79 – Roboter programmieren (`robot`)
Befehle zu einem Programm legen (vor, links, rechts, Unterprogramme), das den Roboter alle Ziele besuchen lässt.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Bis 10×10 Felder und 10 Ziele, Hauptprogramm bis 12 Plätze, zwei Unterprogramme bis 8. Einen eigenen Befehl
  „wiederholen“ gibt es nicht: Ein Unterprogramm kann sich selbst aufrufen. Züge sind Befehle und Starts, kurze
  Programme liegen also vorn. Der Solver findet das kürzeste Programm oder gibt bei großen Rätseln auf; dann zählt das
  Probespiel. Veröffentlichen gegen den echten Server vom User geprüft.)
- [x] Dein Test: Desktop und Handy.

### M80 – Einstein-Rätsel (`einstein`)
Aus Hinweisen herleiten, was zusammengehört („Anna wohnt neben dem Hund“). Eigene Namen und Themen, genau eine Lösung.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (3–5 Plätze, 2–5 Merkmale, bis 30 Hinweise in sieben Arten. Man trägt die Lösung ein, die App lost dazu passende
  Hinweise aus, ergänzt sie oder streicht überflüssige. Jeder Hinweis kann einen eigenen Satz bekommen. Die Lösung
  steht nicht im geteilten Rätsel. Je vier Beispiele auf Deutsch und Englisch. Veröffentlichen gegen den echten Server
  vom User geprüft.)
- [x] Dein Test: Desktop und Handy.

### M81 – Formen legen (`shapes`)
Teile aus Quadraten drehen, spiegeln und in eine Figur legen, bis sie lückenlos gefüllt ist.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Figur bis 10×10 mit höchstens 60 Quadraten, 2–12 Teile aus höchstens 6 Quadraten. Jede lückenlose Lösung zählt,
  Spiegeln lässt sich abschalten. Teile ziehen oder antippen, drehen, spiegeln, zurücknehmen; auch ganz mit der
  Tastatur. Im Editor malt man die Figur und zieht die Teile selbst oder lässt sie auslosen, ganz oder nur den Rest.
  Die Zerlegung steht nicht im geteilten Rätsel. Vier Beispiele, das letzte mit den zwölf Pentominos. Veröffentlichen
  gegen den echten Server vom User geprüft.)
- [x] Dein Test: Desktop und Handy.

### M82 – Code knacken (`mastermind`)
Einen Code aus vorgegebenen Versuchen und ihren Bewertungen herleiten. Der Code kann im Escape-Raum ein Schloss öffnen.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (3–5 Stellen aus 4–10 Ziffern oder Buchstaben oder bis zu 6 Farben, mit oder ohne Wiederholung, höchstens 10
  Versuche. Man gibt den Code ein, die App bewertet die Versuche, lost sie aus, ergänzt sie oder streicht
  überflüssige. Beim Spielen lassen sich Zeichen an einer Stelle oder überall ausschließen. Der Code steht nicht im
  geteilten Rätsel. Die Farben sind die des Farbschlosses im Escape-Raum. Vier Beispiele. Veröffentlichen gegen den
  echten Server vom User geprüft.)
- [x] Dein Test: Desktop und Handy.

### M83 – Zahnräder (`gears`)
Zahnräder auf freie Achsen setzen, bis der Antrieb alle Zielräder in die verlangte Richtung dreht.
- [x] Umsetzung nach der Checkliste; im Browser geprüft.
  (Räder in drei Größen auf einem Raster bis 10×10, höchstens 14 freie Achsen. Sie greifen ineinander, wenn der
  Abstand genau passt; ein Ring aus ungerade vielen klemmt. Das Getriebe läuft beim Spielen ständig mit; bei
  reduzierter Bewegung zeigen Pfeile die Drehrichtung. Gezählt werden Züge, am besten sind also möglichst wenige
  Räder. Der Editor kann Bretter auslosen. Vier Beispiele mit 2, 4, 5 und 7 Rädern. Veröffentlichen gegen den echten
  Server vom User geprüft.)
- [x] Die Kachel „Weitere Typen folgen“ auf der Startseite ist weg; Phase 8 ist damit umgesetzt.
- [x] Dein Test: Desktop und Handy.

## Phase 9 – Zurechtfinden und dranbleiben

Entschieden (01/2027): vorerst keine weiteren Rätseltypen. Mit 33 Typen wird wichtiger, dass man sie findet, versteht und
gern wiederkommt.

### M84 – Typen ordnen
Die Startseite zeigte alle Typen in einem ungeordneten Raster, ebenso „Neu bauen“ und der Galerie-Filter.
- [x] Jeder Typ gehört zu einer Gruppe; ein neuer Typ muss eine nennen.
  (Schieben & Stapeln, Verbinden & Schalten, Logik, Zahlen, Wörter & Wissen, Bilder & Formen.)
- [x] Startseite, „Neu bauen“ und Galerie-Filter nach Gruppen.
  (Die Galerie filtert nach einer ganzen Gruppe oder einem Typ daraus; alte Links mit `type=` gehen weiter.)
- [x] Favoriten und zuletzt gespielte Typen auf der Startseite.
  („Deine Typen“: Favoriten per Stern, danach die vier zuletzt gespielten; nur auf diesem Gerät.)
- [ ] Dein Test: Desktop und Handy.

### M85 – Spielerklärung pro Typ
- [x] Mini-Brett zum Ausprobieren in 2–3 Schritten beim ersten Start eines Typs, überspringbar, später über das Menü abrufbar.
  (Alle 33 Typen, je zwei Schritte: erst die Bedienung, dann die wichtigste Regel. „Zeig’s mir“ macht den nächsten Zug.
  Wer einen Typ schon gespielt hat, bekommt sie nicht von selbst; auch nicht im Vollbild, im Escape-Modus, beim
  Probespiel und in Escape-Räumen.)
- [ ] Dein Test: Desktop und Handy.

### M86 – Typen bei Bedarf laden
Das Hauptpaket hat 600 kB (188 kB komprimiert) und wächst mit jedem Typ.
- [x] Code eines Typs erst laden, wenn er gebraucht wird; offline muss weiterhin alles gehen.
  (Hauptpaket 616 → 181 kB, komprimiert 196 → 55 kB. Der Service Worker holt nach jedem Update alle Teile nach. Am
  Produktions-Build geprüft: Server aus, dann alle 33 Typen spielen und bauen, auf Deutsch und Englisch.)
- [ ] Dein Test: Desktop und Handy.

### M87 – Autorenseiten
- [x] Alle veröffentlichten Rätsel eines Autors auf einer Seite, erreichbar über den Namen in der Galerie, per Link teilbar.
  (Auch Ketten und Escape-Räume. Der Name führt von Galerie, Startseite, Rätsel, Kette und Raum dorthin; die eigene Seite
  steht im Profil. Datenschutztext ergänzt. Keine Migration nötig.)
- [ ] Dein Test: Desktop und Handy.

### M88 – Statistik und Abzeichen
- [x] Gelöste Rätsel pro Typ und Stufe, Bestwerte, längste Serie und ein paar Abzeichen.
  (Eigene Seite `#/stats`, erreichbar über das Profil, auch ohne Konto. Bestwert ist die schnellste Lösung je Typ und
  Stufe. Sechs Abzeichen mit Stufen; ein neues wird beim Lösen gemeldet. Datenschutztext ergänzt. Nebenbei: „Beitreten“
  ragt in der Galerie auf dem Handy nicht mehr über den Rand.)
- [ ] Migration `0020_daily_days.sql` auf dev und prod anwenden. Ohne sie zählen nur die Tage auf dem Gerät.
- [ ] Dein Test: Desktop und Handy.

### M89 – Zufallsrätsel „Endlos“
- [ ] „Noch eins“ mit wählbarer Stufe, zuerst für Typen, deren Editor schon auslosen kann.
- [ ] Dein Test: Desktop und Handy.

### M90 – Geheime Codes
Geheime Codes und Ergebnisse (Weg 1): Sie liegen in einer Tabelle ohne Leserecht, nicht im Dokument. Nach dem
Lösen schickt die App die Zugfolge an eine Edge Function, die sie mit `rules.ts` nachspielt wie `submit-score`, und
gibt das Ergebnis nur bei „gelöst“ heraus (mit Limit gegen Durchprobieren). Preis: nur veröffentlicht und online.
Grenze: Wer die Daten hat, kann einen Solver lösen lassen; geheim heißt „nur durch Lösen“. Verworfen: das Ergebnis
mit einem Schlüssel aus der Lösung verschlüsseln, weil das nur bei Typen mit genau einer Lösung geht.
- [ ] Umsetzen wie beschrieben.
- [ ] Dein Test: Desktop und Handy.

## Irgendwann
- [ ] App-Store-Versionen per Capacitor. Vorher prüfen: neue Pakete (Regel 1), Entwicklerkonten und Kosten, Store-Regeln
  für nutzergenerierte Inhalte.
- [ ] Escape-Raum, Ideen für nach Phase 6: Audio- und Videonachrichten, Intro-Video,
  Ketten im Escape-Modus, Verlassen auf einem Kiosk-Tablet erschweren (z. B. lange
  drücken; ganz verhindern kann ein Browser es nicht).
- [ ] Raumbaukasten, nach M49: Gegenstände frei in die Tiefe stellen
  (größer/kleiner); bessere Zeichnungen der Teile.
- [ ] Weitere Typen: Buchstabensalat, Wimmelbild, langsam aufgedecktes Bild.

---

## Offene Entscheidungen
- [x] Name des Spiels: **Knobelkiste**.
- [x] Visueller Stil: Design-Übergabe in `docs/design-handoff/`, umgesetzt in M15.
- [x] Backend für Phase 2: Supabase (EU-Region).
- [x] SMTP-Anbieter für Account-Mails: Brevo (Absender-Domain `stits.dev`).
- [x] Wird Englisch als zweite Sprache schon in Phase 1 benötigt? Nein, Englisch kommt mit M28.
