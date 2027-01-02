# Architektur

## Überblick

```
┌──────────────────────────── Browser / PWA ────────────────────────────┐
│  UI (lit-html)                                                        │
│   Views: Start · Bibliothek · Spielen · Editor                        │
│        │                                                              │
│  Core: Router · Store · Registry · Share-Codec · Storage · Grid-Utils │
│        │                                                              │
│  Puzzle-Plugins: quiz · laser · rushhour · …                          │
│   je: logic (rein) · solver (rein) · render · editor                  │
└───────────────────────────────────────────────────────────────────────┘
Phase 2: + Backend (Galerie, Accounts, Bewertungen)
```

## Tech-Entscheidungen

| Bereich | Entscheidung | Begründung |
|---|---|---|
| Templates | `lit-html` (`html` und `svg`) | klein, nah am Standard, effizientes Diffing |
| Komponenten | Funktionen, die Templates zurückgeben; Custom Elements nur bei echtem Bedarf | so wenig Abstraktion wie möglich |
| Spielfeld | **SVG** mit `viewBox` | skaliert automatisch, Pointer Events pro Element, gut testbar; Canvas nur, falls Performance es später verlangt |
| Sprache | TypeScript, nur „erasable syntax“ | Typsicherheit; Tests laufen direkt in Node ohne Build |
| Build | Vite | einzige Build-Abhängigkeit, schneller Dev-Server |
| Tests | `node --test` | eingebaut, keine Abhängigkeit |
| Routing | eigener Hash-Router | funktioniert auf statischem Hosting; Hash wird nie an den Server gesendet |
| State | eigener Mini-Store (Zustand, `subscribe`, `set`) und ein Render-Loop | ca. 30 Zeilen |
| Lokale Speicherung | IndexedDB mit kleinem eigenen Wrapper | eigene Rätsel, Fortschritt |
| Kompression | `CompressionStream('deflate-raw')` | nativ, kein lz-string |
| Hashing | eigenes synchrones SHA-256 (`core/hash.ts`) | `crypto.subtle` ist nur asynchron; Plugins und Editoren hashen so ohne Async-Umwege. Im Test gegen `crypto.subtle` geprüft |
| Offline | `manifest.webmanifest` und handgeschriebener Service Worker | PWA ohne Workbox |

### tsconfig (wichtige Optionen)

```jsonc
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true,
    "lib": ["ES2022", "DOM", "DOM.Iterable"]
  }
}
```

## App-Module (`src/app/`, M51)

`main.ts` startet nur. Zustand, Laden und Aktionen liegen in einem Modul je Bereich (`play.ts`, `gallery.ts`,
`chains.ts`, `sync.ts`, `room-play.ts` …), die Ansicht zum Zustand in `view.ts`.

- **`state.ts`** enthält nur Typen (`AppState`, `RoomState`, `RoomEditorState` …).
- **`context.ts`** ist die Grundlage: Store, `patch`, Speicher, API, Anmeldung. Es importiert kein anderes App-Modul
  (außer Typen), ist also immer zuerst ausgewertet. Hier wartet die App auch auf die Texte der aktiven Sprache.
- **`render-queue.ts`**: `scheduleRender()` fasst alle Änderungen eines Tasks zu einem Zeichnen zusammen; `main.ts` setzt
  mit `onRender`, was gezeichnet wird. So braucht kein Modul die Ansichten, um ein Zeichnen auszulösen.
- **Zyklen** sind zwischen den Bereichen erlaubt (Teilen braucht Spielen und umgekehrt), aber nur, wenn das andere Modul
  erst **innerhalb von Funktionen** benutzt wird. Objekte, die beim Laden aus anderen Modulen zusammengesetzt werden,
  liegen deshalb in `play-actions.ts` und `editor-actions.ts`; nur `view.ts`, `keyboard.ts` und `main.ts` importieren sie.
- **Keine Variable wird aus einem anderen Modul beschrieben.** Was mehrere Module ändern, steht im Store oder in einem
  Objekt (`full-screen.ts`).

## Ordnerstruktur

```
index.html
public/
  manifest.webmanifest
  sw.js
  icons/
src/
  main.ts                 # nur der Start: Listener, Zeichnen der Seite, Router (M51)
  app/                    # Zustand und Aktionen der App, ein Modul je Bereich (M51, siehe „App-Module“)
  i18n/de.ts              # alle UI-Texte (Deutsch, legt die Schlüssel fest)
  i18n/en.ts              # dieselben Schlüssel auf Englisch (M28)
  i18n/t.ts               # aktive Sprache, t(key, params) mit {platzhalter}, tn() für Mehrzahl, perLocale()
  core/
    types.ts              # PuzzleDocument, PuzzleType-Interface, Hilfstypen
    registry.ts           # Registrierung und Lookup der Rätseltypen
    type-loader.ts        # Typen bei Bedarf laden (rein, M86)
    store.ts              # Mini-Store
    router.ts             # Hash-Router
    session.ts            # Spiel-Session (rein): Historie, Zugfolge (path), Undo/Redo, Neustart, Zugzähler, gelöst
    solution.ts           # Lösung des Solvers Schritt für Schritt, für den Editor (rein, M52)
    timer.ts              # Spielzeit eines Versuchs (rein, Zeitstempel von außen), Anzeige m:ss (M25)
    editor-session.ts     # Editor-Session (rein): Titel, Undo/Redo, readiness (probespielen/teilen)
    document.ts           # Hülle prüfen, loadDocument: Hülle → Typ → migrate → validate
    share.ts              # encode/decode PuzzleDocument <-> URL-Code
    storage.ts            # IndexedDB-Wrapper (+ In-Memory-Variante für Tests/Fallback), Fortschritt, Sync-Markierungen
    grid.ts               # Richtungen, Koordinaten, Raster-Hilfen, Wisch-/Tastenrichtung, Linien (rein)
    search.ts             # generische Breitensuche für Solver (Rush Hour, Eis-Rutschen, Sokoban, Klotski)
    hash.ts               # synchrones SHA-256, Normalisierung von Freitext-Antworten
    test-fixtures.ts      # Mini-Rätseltyp „counter“ nur für Core-Tests
    api.ts, auth.ts, account.ts  # Backend: fetch-Wrapper, Anmeldung, Konto (ab M8/M9)
    publish.ts            # Veröffentlichen prüfen (rein, läuft auch in der Edge Function)
    result.ts             # Ergebnis beim Lösen im Escape-Modus: Code, Text oder https-Link (M42)
    published.ts          # veröffentlichte Rätsel laden, ändern, zurückziehen, Spielzähler
    images.ts             # Bilder: Grenzen, Schlüssel (SHA-256), Typprüfung, Base64
    moderation.ts         # Melden und Moderationsaktionen
    reactions.ts          # Likes und Bewertungen
    authors.ts            # Autorenseite: Name laden, Listen seitenweise ergänzen (rein, M87)
    gallery.ts            # Galerie-Abfragen: Filter, Sortierung, Keyset-Pagination, Filter in der Route
    chains.ts             # Rätsel-Ketten: Laden, Fortschritt/Schlösser, Entwurf, Veröffentlichen (M24)
    scores.ts             # Ranglisten: Lösung nachspielen (auch in der Edge Function), laden, Warteschlange (M25)
    stats.ts              # Statistik und Abzeichen aus dem Fortschritt berechnen (rein, M88)
    daily.ts, day.ts      # Rätsel des Tages: laden, Tagesrangliste, Serie, Planung; Kalendertage rechnen (M26)
    sync.ts               # Bibliothek, Fortschritt, Escape-Räume und Spielstände mit dem Konto abgleichen (M27, M48)
    difficulty.ts         # gemeinsame Schwierigkeitsskala 1–3 (aus minMoves bzw. Bewertungen)
    puzzle-theme.ts       # Rätsel-Themes: Rollen, Prüfung, Farbrechnung, Kontrastprüfung (M29)
    theme-presets.ts      # vorgefertigte Themes (M29)
    saved-themes.ts       # eigene Theme-Vorlagen: Liste prüfen, anlegen, umbenennen, löschen (M30)
    icon-catalog.ts       # Icon-Katalog: Icon-Rollen und IDs, auch für den Server (M31)
  server/
    publish-handler.ts    # Request-Handler der Edge Function „publish“ (laufzeitneutral, mit node --test getestet)
    cleanup-handler.ts    # Request-Handler der Edge Function „cleanup-images“ (quiz-images und user-images)
    score-handler.ts      # Request-Handler der Edge Function „submit-score“ (M25)
    round-handler.ts      # Request-Handler der Edge Function „round“: Runden starten, beitreten, Ereignisse (M47)
  ui/
    views/                # home.ts, library.ts, play.ts (Hüllen), play-stage.ts (Bühne), editor.ts, chain.ts …
    fullscreen.ts         # Browser-Vollbild und Wake Lock (M41)
    room-images.ts        # Standardbilder für Escape-Räume als SVG (M44)
    room-parts.ts         # Bauteile des Raumbaukastens als SVG (M49)
    thing-icons.ts        # Symbole der Gegenstände im Inventar (M56)
    room-chunk.ts         # alles für Escape-Räume, per import() nachgeladen (M44)
    views/room-editor/    # Escape-Raum-Editor (M50): index, topbar, outline, stage, inspector*, effect-chain, check-panel, states (M55), things (M56) …
    tokens-escape.css     # ergänzende Tokens des Escape-Raum-Editors (M50)
    room-editor.css       # Styles des Escape-Raum-Editors, nach styles.css eingebunden (M50)
    components/press-guard.ts  # Klick nur, wenn der Druck auf dem Knopf begann (Knöpfe, die beim Lösen erscheinen)
    components/           # dialog, share-dialog, grid-editor, tap, swipe …
    palette.ts            # Rollen-Paletten der Renderer: Standard-CSS und Theme als Inline-Stil (M29)
    piece-icons.ts        # Icons aus src/icons/pieces/ (Vite ?raw) für die Renderer (M31)
  icons/pieces/           # Icon-Dateien <id>.svg, selbst gezeichnet (M31)
    styles.css
  puzzles/
    index.ts              # registriert alle Typen: Kurzangaben (typeInfos) und import() je Typ (typeLoader, M86)
    example-index.ts      # Titel, Zugzahl, Schlüssel der Beispiele; erzeugt mit `npm run examples` (M86)
    all.ts                # alle Typen und Beispiele auf einmal, nur für Tests und Skripte
    rules.ts              # registriert die Regeln aller Typen (ohne UI, für den Server)
    rushhour/  { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    laser/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    quiz/      { index.ts, info.ts, rules.ts, logic.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    ice/       { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    sokoban/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    klotski/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    lightsout/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    pipes/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    flow/      { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    watersort/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    sudoku/    { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    cipher/    { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    wordsearch/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    tents/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    sliding/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    binairo/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    mines/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    onestroke/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    hanoi/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    bridges/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    loop/      { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    kenken/    { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    kakuro/    { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    gates/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    differences/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    crossword/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    sorting/   { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    robot/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    einstein/  { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, sentence.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    shapes/    { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    mastermind/ { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    gears/     { index.ts, info.ts, rules.ts, logic.ts, solver.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
    nonogram/  { index.ts, info.ts, rules.ts, logic.ts, edit.ts, render.ts, editor.ts, examples.ts, *.test.ts }
  rooms/                  # Escape-Räume (Phase 6), kein Rätseltyp, rein und DOM-frei (M43)
    logic.ts              # Datenformat, loadEscapeRoom, Codes, Fortschritt aus Ereignissen, mergeShared
    check.ts              # Prüfung: Sieg erreichbar, Sackgassen, Unerreichbares
    examples.ts           # Beispiel-Escape-Raum „Das Arbeitszimmer“ / „The Study“ (je Sprache)
    save.ts               # gespeichertes Spiel: Schlüssel, Prüfung beim Laden (M44)
    edit.ts               # Bearbeiten für den Editor, Entwurfs-Probleme, Bild-Schlüssel (M45)
    publish.ts            # Prüfung vor dem Veröffentlichen, auch auf dem Server (M46)
    published.ts          # veröffentlichte Räume: Laden, Galerie, eigene, Melden, Moderation (M46)
    group.ts              # gemeinsam spielen: Codes, Namen, Ereignisse prüfen und nachspielen, Rundenstand (M47)
    round-api.ts          # Runden auf dem Server: starten, beitreten, Ereignisse, Stand abfragen, verlassen (M47)
    templates.ts          # fertig eingerichtete Räume für den Baukasten (M59)
    compose.ts            # Raumbaukasten: Perspektive, Teile, Farben, Zustände und Licht (M55), Format, Bearbeiten (M49)
    refs.ts               # Editor: Verweis-Index, wer was benutzt (M50)
    selection.ts          # Editor: die eine Auswahl, Prüfung nach Änderungen (M50)
    issues.ts             # Editor: Prüf-Ergebnis als Probleme und Hinweise, Status, Stufen, Ursache (M50)
supabase/
  migrations/             # SQL, von Hand im Dashboard angewendet
  templates/              # Mail-Vorlagen, Sprache nach user_metadata.lang (M28)
  functions/publish/      # Edge Function (Deno), importiert src/server/publish-handler.ts
  functions/cleanup-images/  # Edge Function (Deno), importiert src/server/cleanup-handler.ts
  functions/submit-score/ # Edge Function (Deno), importiert src/server/score-handler.ts
  functions/round/        # Edge Function (Deno), importiert src/server/round-handler.ts (M47)
  config.toml             # nur für das Deployment der Functions
docs/
```

## Das Datenformat: `PuzzleDocument`

Jedes Rätsel, egal welcher Typ, steckt in derselben Hülle:

```ts
type PuzzleDocument<D = unknown> = {
  format: 1;              // Version der Hülle
  type: string;           // z. B. "laser"
  typeVersion: number;    // Version des Typ-Datenformats
  meta: {
    title: string;
    author?: string;
    description?: string;
    createdAt: string;    // ISO-Datum
    verified?: boolean;   // vom Ersteller gelöst
    minMoves?: number;    // vom Solver ermittelt
    lang?: "de" | "en";   // Sprache der Texte (M28); andere Werte werden wie unbekannte Felder verworfen
    theme?: { colors: Record<ThemeRole, string>;    // Farben des Spielfelds (M29); ungültig = still verworfen
              icons?: Partial<Record<IconRole, string>> };  // Icons aus dem Katalog (M31)
    result?: string;      // Ergebnis beim Lösen im Escape-Modus (M42), getrimmt, höchstens 500 Zeichen
  };
  data: D;                // typspezifisch
};
```

## Die Plugin-Schnittstelle: `PuzzleType`

```ts
type PuzzleType<D, S, M> = {
  id: string;                       // "laser"
  version: number;                  // aktuelle typeVersion
  name: string;                     // i18n-Key
  description: string;              // i18n-Key, ein Satz für die Startseite
  group: PuzzleGroup;               // M84: Gruppe, in der der Typ aufgeführt wird
  icon: SVGTemplateResult;          // Linien-Symbol: Pfade für viewBox 24×24, Strich 2, runde Enden
  color: { dark: string; light: string };  // Typfarbe je Theme, nur für Akzente (Kachel, Badge, Fortschritt)
  controls?: { undo?: boolean; moves?: boolean };  // Core-Bedienelemente abschalten (Quiz: kein Undo, kein Zugzähler)
  themeRoles?: ThemeRole[];         // M29: Rollen, die der Renderer aus einem Theme nimmt; ohne = nicht themebar
  themeFixed?: { light: string; dark: string }[];  // M29: Farben der Regeln auf dem Brett (Laserfarben)
  themeParts?: Record<ThemeRole | "fixed", MessageKey>;  // M30: Namen der Rollen im Typ („Kisten“, „Boden“)
  iconRoles?: IconRole[];           // M31: Teile, die ein Icon aus dem Katalog zeigen können

  // --- Daten ---
  createDefault(): D;               // Startpunkt für den Editor
  validate(data: unknown): D;       // wirft bei ungültigen Daten (Links sind nicht vertrauenswürdig!)
  migrate?(data: unknown, fromVersion: number): unknown;
  minVersion?(data: D): number;     // älteste typeVersion, die diese Daten darstellen kann (seit M23)
  parseDraft?(data: unknown): D;    // nur Struktur prüfen: Editor-Entwürfe mit Problemen laden (darf Editor-Felder behalten)
  problems?(data: D): string[];     // lokalisierte Fehlermeldungen für die Live-Validierung im Editor

  // --- Spiellogik (rein, DOM-frei) ---
  initState(data: D): S;
  applyMove(data: D, state: S, move: M): S | null;  // null = ungültiger Zug
  isSolved(data: D, state: S): boolean;

  // --- Solver (optional, rein) ---
  // `from` (M53): ab diesem Zustand eines laufenden Versuchs statt vom Start, für Hinweise
  solve?(data: D, limits: { maxNodes: number }, from?: S): SolveResult<M>;

  // --- Spielerklärung ---
  tutorial(lang: PuzzleLang): Tutorial<D, M>;       // M85: winziges Rätsel mit 2–3 Schritten

  // --- Darstellung ---
  renderPlay(ctx: PlayContext<D, S, M>): TemplateResult;
  renderEditor(ctx: EditorContext<D>): TemplateResult;
  renderPreview?(data: D, theme: PuzzleTheme | undefined): TemplateResult;  // M32: Startstellung für Karten
};

type SolveResult<M> =
  | { status: "solved"; moves: M[] }
  | { status: "unsolvable" }
  | { status: "aborted" };          // Suchlimit erreicht

type PlayContext<D, S, M> = {
  data: D; state: S;
  dispatch(move: M): void;          // Core ruft applyMove, speichert History (Undo/Redo), prüft isSolved
  images: ImageSource;              // ab M14: url(key) → Adresse, "loading" oder null (nicht verfügbar)
  theme?: PuzzleTheme;              // ab M29: Theme des Rätsels, undefined = Standardfarben (auch im EditorContext)
};

type EditorContext<D> = {
  data: D;
  update(next: D, group?: number): void;  // Core speichert Undo-History; gleiche group (ein Mal-Strich) = ein Undo-Schritt
  images: ImageSource & { add(file: Blob): Promise<string> };  // ab M14: Bild verkleinern, speichern, Schlüssel liefern
};
```

Seit M10 ist die Schnittstelle zweigeteilt: `PuzzleRules<D, S, M>` enthält `id`, `version` und alle Daten-, Spiel- und
Solver-Funktionen (also alles oben ohne Texte, `controls`, `problems` und Darstellung). Jeder Typ exportiert sie aus
`rules.ts` (dazu optional `levels`: Zuggrenzen für leicht/mittel/schwer), `index.ts` ergänzt UI und Texte (`{ ...rules, name, …, renderPlay }`). So kann die Edge Function die Regeln
importieren, ohne lit-html oder das DOM zu laden. `src/puzzles/rules.test.ts` prüft, dass beide Registrierungen übereinstimmen.

**Editor-Felder:** `parseDraft` darf Felder behalten, die nur der Editor braucht (z. B. das Bild hinter den Hinweisen eines
Nonogramms), `validate` gibt nur zurück, was zum Spielen nötig ist. Teilen und Veröffentlichen schicken deshalb das geprüfte
Dokument (`shareableDocument` in `core/document.ts` = `loadDocument(…).doc`), nie den rohen Entwurf. Gespielt wird ohnehin
immer das Ergebnis von `loadDocument`, also hängt auch der Fortschrittsschlüssel nicht an Editor-Feldern. (Seit M22.)

**Versionen und Inhaltsschlüssel:** Der Fortschrittsschlüssel (`progressKey`, in der Galerie `content_key`) hasht `type`,
`typeVersion` und `data`. Damit eine neue `typeVersion`, die alte Daten unverändert lässt, nicht alle Schlüssel ändert
(Fortschritt und „gelöst“-Markierung weg, Duplikate wieder veröffentlichbar), stempelt `loadDocument` das Dokument mit
`minVersion(data)`: der ältesten Version, die diese Daten darstellen kann. Ein Laser-Rätsel ohne Erweiterungen bleibt so
Version 1, auch in Teilen-Links und in der Galerie, und öffnet sich weiter in älteren App-Versionen. Voraussetzung:
`validate` gibt alte Daten Byte für Byte gleich zurück (neue optionale Felder fehlen, statt mit Standardwert dazustehen).
Ohne `minVersion` gilt die aktuelle `version` (so beim Quiz, dessen Schlüssel sich mit Version 2 einmal geändert haben).
(Seit M23, eine bewusste Core-Änderung.)

**Wichtig:** Undo/Redo, Zugzähler, Timer, „Gelöst!“-Dialog und Neustart gehören in den **Core**, nicht in die Plugins.
Ein Plugin liefert nur reine Zugfunktionen und Darstellung.

## Gemeinsame Raster-Bausteine (`core/grid.ts` und `ui/components/grid-editor.ts`)

- Richtungen als `"N" | "E" | "S" | "W"` mit `DELTA = { N: [0,-1], E: [1,0], S: [0,1], W: [-1,0] } as const` (y wächst nach unten).
- Generischer **Grid-Editor**: Rastergröße einstellen, Werkzeug-Palette, Tippen platziert, erneutes Tippen dreht, Radierer-Werkzeug.
  Plugins liefern nur ihre Palette und eine Funktion `applyTool(data, tool, x, y) → D`.
- Optional ein Randring aus Zellen um das Spielfeld (x/y = −1 bzw. Breite/Höhe), z. B. für Ausgänge.
- Das gewählte Werkzeug steckt in nativen Radio-Buttons (kein App-Zustand nötig).
- **Malen durch Ziehen** (seit M16): Werkzeuge mit `paint: true` in der Palette (z. B. Wand, Radierer) wirken schon beim
  Drücken und dann auf jedes Feld, über das der Finger zieht. Lücken zwischen zwei Pointer-Events füllt `lineCells`,
  jedes Feld zählt einmal pro Strich, der Rand nimmt keine Farbe an. Das Plugin bekommt die Felder über `onPaint(tool,
  cells, group)` und gibt `group` an `ctx.update` weiter: Der Core ersetzt dann den neuesten Verlaufseintrag, statt einen
  neuen anzulegen (`updateData` in `editor-session.ts`), sodass ein Strich ein Undo-Schritt ist. Undo/Redo beendet eine Gruppe.
  Per Tastatur (Enter) wirken auch Mal-Werkzeuge über `onTap` auf ein einzelnes Feld.
- Antippen = `pointerdown` + `pointerup` auf demselben Element (`ui/components/tap.ts`, auch beim Spielen genutzt);
  kein `click`, weil Touch-Browser Klicks verzögern oder verschlucken.
- `applyTool`/`resize` liegen rein und getestet in `edit.ts`; `editor.ts` enthält nur die Darstellung.
- Tastatur: Nur ein Feld ist in der Tab-Reihenfolge („roving tabindex“), Pfeiltasten bewegen den Fokus, Enter/Leertaste
  wendet das Werkzeug an. Über `describe(x, y)` sagt das Plugin Screenreadern, was auf einem Feld liegt.

### Spielfiguren steuern (`ui/components/swipe.ts`, seit M16)

Für Typen mit einer Figur (Eis-Rutschen, Sokoban): `swipeStart`/`swipeEnd`/`swipeCancel` auf dem Spielfeld liefern die
Wischrichtung (dominante Achse, mindestens 24 px; kürzer liefert `"tap"`, z. B. um auf ein Feld zu tippen, siehe Eis-Rutschen und Sokoban), `directionKey` übersetzt Pfeiltasten und WASD
(Tastenkombinationen wie Strg+Z bleiben frei) und `directionPad` zeigt vier 44-px-Knöpfe als Alternative. Die reine
Logik dazu (`swipeDir`, `keyDir`) liegt getestet in `core/grid.ts`.

### Editor-Ablauf

- Jede Änderung landet in der Undo-Historie des Editors (Core). Kurz nach der letzten Änderung läuft der Solver
  (Ergebnisse pro Datenobjekt zwischengespeichert, Undo ist also sofort geprüft).
- „Probespielen“ geht nur ohne Probleme. Wer dabei löst, verifiziert genau diesen Datenstand;
  jede weitere Änderung hebt das auf, Undo stellt es wieder her.
- Teilen nur, wenn verifiziert und der Solver das Rätsel nicht als unlösbar erkannt hat (`readiness()`).
- **Automatisches Speichern:** Ein neues Rätsel (`#/new/<typ>`) bekommt sofort eine ID, wird aber erst bei der
  ersten Änderung gespeichert; dann wird die Adresse per `replaceState` zu `#/edit/<id>`. Danach wird jede Änderung
  kurz verzögert (400 ms) gespeichert, beim Verlassen der Route oder Verstecken der Seite sofort.
  Gespeichert werden auch unfertige Entwürfe; geladen werden sie über `loadDocument(…, { draft: true })`,
  das statt `validate` die rein strukturelle Prüfung `parseDraft` nutzt. `meta.verified` und `meta.minMoves`
  werden beim Speichern aus dem aktuellen Stand abgeleitet.
- „In meine Bibliothek kopieren“ (bei Beispielen und geteilten Rätseln) legt einen neuen, unverifizierten Entwurf an.

## Die MVP-Rätseltypen im Detail

### Rush Hour (`rushhour`)

```ts
type RushHourData = {
  width: number; height: number;          // Standard 6×6
  blocks: { id: string; x: number; y: number; length: number;
            axis: "h" | "v"; target?: true }[];
  exit: { side: "N" | "E" | "S" | "W"; index: number };
};
type RushHourState = { pos: number[] };   // Position jedes Blocks entlang seiner Achse
type RushHourMove = { block: number; delta: number };
```

- Genau ein Block ist `target`, und seine Achse muss zur Ausgangsseite passen.
- Gelöst, wenn der Zielblock die Kante am Ausgang berührt.
- Bedienung: Block ziehen (Pointer Capture), rastet auf Felder ein. Ein Zug ist eine zusammenhängende Verschiebung.
- Solver: Breitensuche über Zustände, liefert die minimale Zuganzahl (= Schwierigkeit).

### Laser & Spiegel (`laser`)

```ts
type Color = "red" | "green" | "blue";
type LaserCell =
  | { kind: "wall" }
  | { kind: "emitter"; dir: Dir; color?: Color }      // ohne Farbe: rot (Rot wird nie gespeichert)
  | { kind: "target"; color?: Color }                 // ohne Farbe: jeder Strahl
  | { kind: "mirror"; orientation: "/" | "\\"; rotatable: boolean }
  | { kind: "splitter"; orientation: "/" | "\\"; rotatable: boolean }  // seit Version 3
  | { kind: "filter"; color: Color };                 // seit Version 4
type LaserData = { width: number; height: number;
                   cells: { x: number; y: number; cell: LaserCell }[];
                   inventory?: number };                // 1–3 Spiegel zum Setzen, seit Version 2
type LaserState = { orientations: Record<string, "/" | "\\">;  // drehbare Spiegel und Teiler, Key "x,y"
                    placed: Record<string, "/" | "\\"> };      // gesetzte Inventar-Spiegel
type LaserMove = { x: number; y: number };                       // ein Antippen
```

- **Versionen:** 1 Spiegel, Wände, Ziele, rote Laser; 2 Inventar; 3 Strahlteiler; 4 Farben. Jede Version liest die älteren
  Daten unverändert (`migrate` gibt sie durch), und `minVersion` liefert die älteste Version, die ein Rätsel darstellen kann.
  Optionale Felder fehlen, statt mit Standardwert dazustehen (`inventory: 0` und `color: "red"` werden beim Prüfen entfernt),
  damit gleiche Rätsel gleich aussehen und alte Inhaltsschlüssel bleiben (siehe „Versionen und Inhaltsschlüssel“).
- Reflexion: `/` = `{ N→E, E→N, S→W, W→S }`, `\` = `{ N→W, W→N, S→E, E→S }`. Ein **Teiler** lässt den Strahl weiterlaufen
  und erzeugt zusätzlich den gespiegelten Strahl.
- **Strahlverfolgung** (`traceBoard` auf einem kompakten `Board` mit einem Code pro Feld): Laser nacheinander, der gespiegelte
  Teil eines Teilers kommt nach dem aktuellen Strahl dran. Ein Strahl endet am Rand, an Wand, Laser oder einem Filter anderer
  Farbe, oder wenn er ein Feld in einer Richtung und Farbe betritt, die schon verfolgt wurde (Schleife oder Einmündung).
  Die Verfolgung liest ein Feld erst, wenn ein Strahl es betritt, und liefert die Felder in der Reihenfolge des ersten
  Betretens (`order`). Eine Änderung an einem Feld ändert also nur, was danach kommt; darauf baut der Solver.
- **Ziele lassen den Strahl durch** (wie ein Sensor). Ein Ziel mit Farbe leuchtet nur bei einem Strahl dieser Farbe.
  Gelöst, wenn alle Ziele getroffen sind. Strahlen werden als animierte SVG-Polylinien gezeichnet (ohne Animation bei
  `prefers-reduced-motion`). Spiegel werden als „/“ gezeichnet und für „\“ um 90° gedreht, so animiert das Umklappen;
  Teiler gestrichelt, gesetzte Spiegel mit gestrichelter Basis.
- **Farben** sind zusätzlich durch Symbole erkennbar (Rot ▲, Grün ■, Blau ◆ auf Laser, Ziel und Filter) und grüne bzw. blaue
  Strahlen durch ein eigenes Strichmuster. Symbole erscheinen nur in Rätseln mit Farben, alte Rätsel sehen aus wie vorher.
- **Züge:** Antippen klappt einen drehbaren Spiegel oder Teiler um. Mit Inventar setzt Antippen eines leeren Feldes einen
  Spiegel „/“, nochmal klappt ihn auf „\“, ein drittes Mal nimmt ihn zurück; ist der Vorrat leer, ist es kein Zug.
- **Solver:** iterative Vertiefung über die Zahl der Antipper. Eine Änderung ist: drehbares Teil umklappen (1), Spiegel „/“
  setzen (1) oder „\“ setzen (2). Eine kürzeste Lösung ändert nur Felder, die ein Strahl betritt (sonst wäre sie ohne diese
  Änderung kürzer). Die Suche wählt Änderungen daher nur aus `order` und nur hinter der vorigen Änderung; so entsteht jede
  Menge von Änderungen genau einmal. Jede Verfolgung zählt als ein Knoten. Gegen Brute Force auf zufälligen 4×4-Brettern getestet.
- **Bedienung:** Ohne Inventar sind nur drehbare Teile antippbar und per Tab erreichbar. Mit Inventar ist jedes Feld antippbar,
  die Tastatur nutzt einen roving tabindex (Pfeiltasten, Enter); der Vorrat steht als Zeile über dem Spielfeld.
- **Editor:** Palette in Gruppen (Grundlagen: Laser, Ziel, Spiegel drehbar/fest, Wand, Radierer; Teiler: drehbar/fest;
  Farben: Filter, „Farbe“). Erneutes Tippen mit demselben Werkzeug dreht Laser (im Uhrzeigersinn), Spiegel und Teiler und
  färbt Filter um; „Farbe“ färbt Laser und Filter rot → grün → blau, Ziele jede → rot → grün → blau. Die Zahl der Spiegel zum
  Setzen steht unter „Einstellungen“. Ein neuer Laser zeigt in die Richtung mit dem meisten Platz. Der Editor zeigt den Strahl
  der Startstellung. Problem „Ziel in einer Farbe, die kein Laser hat“.
- **Beispielrätsel** sind per Skript erzeugt: Lösungsstellung bauen, Ziele auf den Strahl legen, Teile verdrehen. Je
  Erweiterung ein Beispiel, das ohne sie unlösbar bzw. deutlich leichter ist.
- Erweiterungen (später): Portale, „Bomben“-Felder, die nicht getroffen werden dürfen.

### Eis-Rutschen (`ice`, seit M17)

```ts
type IceCell = { x: number; y: number; kind: "wall" | "sand" | "goal" | "start" };
type IceData = { width: number; height: number; cells: IceCell[] };  // 3–14 Felder je Seite, leeres Eis nicht gelistet
type IceState = { x: number; y: number };                            // Position der Figur
type IceMove = "N" | "E" | "S" | "W";                                 // ein Rutschen
```

- Die Figur rutscht, bis ein Fels oder der Rand sie stoppt; auf **Sand** bleibt sie auf dem Sandfeld stehen und kann von dort
  weiterrutschen. Ein Zug, bei dem sie sich nicht bewegt (Fels oder Rand direkt davor), ist ungültig und zählt nicht.
- **Gelöst**, wenn die Figur auf einem Ziel **stehen bleibt**; darüberrutschen zählt nicht. Mehrere Ziele sind erlaubt,
  eines reicht. Genau ein Start, mindestens ein Ziel.
- Solver: Breitensuche über die Position (`core/search.ts`), höchstens 196 Zustände, also auch serverseitig sofort fertig.
  Stufen: bis 4 Züge leicht, bis 9 mittel.
- Bedienung: Wischen, Tippen auf ein Feld in derselben Reihe oder Spalte (rutscht in diese Richtung), Pfeiltasten/WASD auf
  dem fokussierten Spielfeld, Richtungsknöpfe darunter. Die Figur ist eine Gruppe mit CSS-`transform`, so animiert das
  Rutschen (ohne bei `prefers-reduced-motion`). Eine Live-Region sagt Position, Sand und Ziel an.
- Editor: Fels, Sand und Radierer lassen sich ziehen; Start (versetzt den einzigen Start) und Ziel per Tippen.
  Die Figur zeigt im Editor den Start.
- Beispiele sind per Skript erzeugt: Zufallsbretter mit genau dieser minimalen Zugzahl, ausgewählt nach vielen erreichbaren
  Positionen und Sackgassen.

### Sokoban (`sokoban`, seit M18)

```ts
type SokobanData = { rows: string[] };  // XSB-Format: "#" Wand, " " Boden, "." Ziel, "$" Kiste, "*" Kiste auf Ziel,
                                        // "@" Figur, "+" Figur auf Ziel; 3–20 Felder je Seite, alle Zeilen gleich lang
type SokobanState = { player: number; boxes: readonly number[] };  // Zellindizes y · Breite + x
type SokobanMove = "N" | "E" | "S" | "W";                         // ein Schritt; Schieben ist auch ein Schritt
```

- Das XSB-Textformat ist unter Sokoban-Programmen verbreitet und hält Links kurz (etwa 230 Zeichen für die Beispiele).
- Genau eine Figur, mindestens eine Kiste und gleich viele Ziele wie Kisten. Gelöst, wenn alle Kisten auf Zielen stehen.
- Die Kisten behalten im Zustand ihre Reihenfolge, damit jede Kiste dasselbe SVG-Element bleibt und animiert verschoben wird;
  nur der Solver vergleicht sie als Menge.
- **Solver:** Breitensuche nach Schritten über (Figur, Kisten), Kisten sortiert im Schlüssel. Pruning über **tote Felder**
  (`liveCells`: Felder, von denen eine Kiste nie mehr auf ein Ziel kommt, berechnet durch „Ziehen“ von jedem Ziel aus);
  ein Test vergleicht mit einer Suche ohne Pruning. Große, offene Lager brechen ab (im Editor nach etwa 0,5 s am Desktop);
  dann wird ohne `minMoves` veröffentlicht, und die Stufe kommt aus Bewertungen. Stufen: bis 20 Schritte leicht, bis 50 mittel.
- **Bedienung:** Wischen, Pfeiltasten/WASD, Richtungsknöpfe; Tippen auf ein erreichbares Feld läuft dorthin (`walkPath`,
  ohne zu schieben). Die Schritte werden einzeln im Abstand von 90 ms ausgeführt, zählen also einzeln und lassen sich einzeln
  zurücknehmen. Der Lauf stoppt bei jeder anderen Eingabe und sobald die Figur nicht dort steht, wo der nächste Schritt sie
  erwartet (Undo, Neustart, anderes Rätsel). Tippen auf eine Kiste direkt neben der Figur schiebt sie.
- Boden außerhalb der Mauern (für die Figur nicht erreichbar) wird blass gezeichnet.
- **Editor:** Wand und Radierer ziehend; Kiste, Ziel und Figur per Tippen. Kiste und Ziel auf einem Feld ergeben „Kiste auf
  Ziel“, die Figur gibt es nur einmal. Beim Vergrößern kommt Boden dazu.
- Beispiele sind per Skript erzeugt (Zufallsräume, gelöst innerhalb des Server-Limits, ausgewählt nach vielen Schüben).

### Klotski (`klotski`, seit M19)

```ts
type Block = { id: string; x: number; y: number; w: number; h: number; target?: true };  // w, h: 1 oder 2
type KlotskiData = { width: number; height: number; blocks: Block[];                     // 3–10 Felder je Seite
                     exit: { side: "N" | "E" | "S" | "W"; index: number } };             // Startfeld des Ausgangs
type KlotskiState = { pos: readonly number[] };      // linkes oberes Feld jedes Blocks als y · Breite + x
type KlotskiMove = { block: number; x: number; y: number };  // Block an diese Stelle schieben
```

- Eigenes Modul: Teile von Rush Hour (Ausgang im Randring, Blöcke, Ziehen, Tastatur) sind bewusst kopiert und angepasst.
- Der Ausgang ist so breit wie der Zielblock entlang der Seite (2×2: zwei Felder); er hat keine eigene Breite.
  Gelöst, wenn der Zielblock die Kante am Ausgang berührt und mit ihm bündig steht. Genau ein Zielblock.
- **Ein Zug** schiebt einen Block beliebig weit über freie Felder, auch um Ecken (klassische Zählweise). `reachable`
  sucht alle erreichbaren Positionen eines Blocks per Breitensuche in Einzelschritten.
- **Solver:** Breitensuche über `core/search.ts`. Gleich große Blöcke sind austauschbar: Der Zustandsschlüssel listet je
  Größe die sortierten Positionen (der Zielblock ist eine eigene Gruppe). Huarong Dao (81 Züge) braucht so etwa 24 000
  Zustände und 0,2 s, passt also ins Server-Limit. Stufen: bis 12 Züge leicht, bis 35 mittel.
- **Bedienung:** Ziehen mit Pointer Capture. Der Klotz springt auf die erreichbare Position, die dem Finger am nächsten ist,
  und gleitet bis zu einem halben Feld zur nächsten erreichbaren, so lässt er sich um Ecken führen; Loslassen ist ein Zug.
  Tastatur wie bei Rush Hour: Tab wählt einen Klotz, Pfeiltasten schieben ihn feldweise über freie Felder (Vorschau),
  Enter/Leertaste oder Verlassen setzt ab, Esc bricht ab. Klötze sind Gruppen mit CSS-`transform`, Absetzen und Undo
  animieren (ohne bei `prefers-reduced-motion`).
- **Editor:** Klötze 1×1, 2×1, 1×2, 2×2, roter Block, Ausgang (im Randring) und Radierer (ziehend). Ein Größen-Werkzeug auf
  einem Klotz ändert dessen Größe; ein neuer Klotz, der am getippten Feld nicht passt, wird nach links/oben versetzt.
  Der rote Block wird auf einem freien Feld so groß wie möglich (2×2 zuerst). Passt der Ausgang nach einer Änderung am
  Zielblock oder am Brett nicht mehr, rückt er zurück.
- Beispiele: drei per Skript erzeugt (Zufallsbretter mit zwei bis sechs freien Feldern, ausgewählt nach Zugzahl), dazu der
  traditionelle Aufbau Huarong Dao.

### Lights Out (`lightsout`, seit M20)

```ts
type LightsOutData = { rows: string[] };          // "." Licht aus, "*" Licht an, "#" Loch; 3–10 Felder je Seite
type LightsOutState = { on: readonly boolean[] }; // je Zelle (y · Breite + x), Löcher immer false
type LightsOutMove = { x: number; y: number };    // ein Feld antippen
```

- Ein Tipp schaltet das Feld und seine bis zu vier Nachbarn um (nicht über Löcher und den Rand). Gelöst, wenn alle Lichter
  aus sind. Mindestens ein Feld; ein Muster ohne Lichter meldet nur der Editor („schon gelöst“).
- **Solver:** Die Reihenfolge der Tipps ist egal und zweimal tippen hebt sich auf, eine Lösung ist also eine Menge x mit
  A·x = b über GF(2). Gauß-Elimination (Bitsets mit 32 Feldern pro Wort) findet eine Lösung oder beweist, dass es keine gibt.
  Alle Lösungen unterscheiden sich um Vektoren des Nullraums; die 2^k Kombinationen der k Basisvektoren werden per Gray-Code
  durchprobiert (ein XOR pro Schritt), die mit den wenigsten Tipps gewinnt. 2^k zählt als Knotenzahl: Ist sie größer als das
  Limit, bricht der Solver ab. Rechteckige Bretter bis 10×10 haben höchstens k = 8 (9×9). Stufen: bis 4 Tipps leicht, bis 9 mittel.
- **Bedienung:** Antippen (`ui/components/tap.ts`); Tastatur per roving tabindex: Pfeiltasten springen zum nächsten Feld
  in dieser Richtung und überspringen Löcher, Enter/Leertaste schaltet. Eine Live-Region sagt, wie viele Lichter noch an sind.
  Umschalten ist per CSS-Übergang animiert (ohne bei `prefers-reduced-motion`). Lichter heben sich durch Helligkeit,
  Glühen und einen hellen Punkt ab.
- **Editor:** „Rückwärts tippen“ wendet einen Spielzug auf das Muster an; nur so gebaute Rätsel sind immer lösbar.
  „Licht“ schaltet ein einzelnes Licht (auf einem Loch entsteht ein Feld), dann prüft der Solver. „Loch“ und Radierer
  (Feld mit Licht aus) formen das Brett; Licht, Loch und Radierer wirken ziehend. Löcher sind im Editor gestrichelt umrandet.
- Beispiele sind per Skript erzeugt: zufällig rückwärts getippt auf vorgegebenen Formen, ausgewählt nach Zahl der Tipps
  und vielen Lichtern.

### Rohre (`pipes`, seit M21)

```ts
type PipesData = {
  rows: string[];                  // je Zelle eine Hex-Ziffer: Rohrenden N = 1, E = 2, S = 4, W = 8 (Startdrehung); 0 = leer
  source: { x: number; y: number };
  fixed: number[];                 // Zellindizes (y · Breite + x) fester Kacheln, aufsteigend
};
type PipesState = { turns: readonly number[] };  // Vierteldrehungen je Zelle (Zahl der Tipps; die Form zählt modulo 4)
type PipesMove = { x: number; y: number };       // eine Kachel im Uhrzeigersinn drehen
```

- Die Form folgt aus der Maske: Ende (1 Ende), Gerade, Kurve, T, Kreuz. Kreuze und leere Felder drehen nicht.
  Der Zustand zählt die Drehungen ungekürzt, damit die Animation immer im Uhrzeigersinn läuft.
- **Gelöst**, wenn jedes Rohrende auf ein Rohrende der Nachbarkachel trifft (keines zeigt auf den Rand oder ins Leere)
  und alle Kacheln mit der Quelle verbunden sind. Schleifen sind erlaubt.
- **Solver:** Backtracking über die Drehung jeder Kachel. Der Wertebereich einer Zelle ist die Menge der Masken, die sie noch
  annehmen kann (16-Bit-Menge). Propagation: Nachbarn müssen sich über das Rohrende zwischen ihnen einig sein, am Rand ist
  keines erlaubt. Verzweigt wird auf der Zelle mit den wenigsten Masken, billigste Drehung zuerst. Ein Knoten fällt weg, wenn
  die Summe der billigsten Drehungen das bisher beste Ergebnis nicht schlagen kann (Branch & Bound) oder ein Rohr die Quelle
  nicht mehr erreichen kann. Kosten je Kachel = Vierteldrehungen im Uhrzeigersinn (0–3), also ergibt sich die minimale
  Zahl an Tipps. Zufällige 10×10-Netze, auch mit vielen Schleifen, brauchen nur Millisekunden.
  Stufen: bis 12 Drehungen leicht, bis 30 mittel.
- **Bedienung:** Antippen dreht (`ui/components/tap.ts`), per CSS animiert. Verbundene Rohre füllen sich mit Wasser,
  gestaffelt nach dem Abstand zur Quelle (`transition-delay`), abgetrennte leeren sich sofort; ohne Animation bei
  `prefers-reduced-motion`. Feste Kacheln haben Nieten. Tastatur per roving tabindex wie bei Lights Out
  (leere Felder werden übersprungen); eine Live-Region sagt, wie viele Rohre verbunden sind.
- **Editor:** Mit „Rohr“ zieht man von Feld zu Feld; zwischen aufeinanderfolgenden Nachbarfeldern entsteht ein Rohr
  (`drawPath`, die Formen ergeben sich daraus). Weil ein Strich in mehreren `onPaint`-Aufrufen ankommt, merkt sich der
  Editor die letzte Zelle des Strichs. Per Tastatur verbindet Enter auf zwei Nachbarfeldern nacheinander. Weitere Werkzeuge:
  Quelle, Drehen (eine Kachel), Fest, Radierer (entfernt auch die Rohrenden der Nachbarn, die hineinführen). Der Knopf
  „Verdrehen“ dreht alle drehbaren Kacheln zufällig. Gebaut wird also in gelöster Stellung, dann gemischt.
- Beispiele sind per Skript erzeugt: von der Quelle aus gewachsene Zufallsnetze (eines mit Schleife, zwei mit festen Kacheln),
  zufällig verdreht, ausgewählt nach Zahl der Drehungen.

### Farbwege (`flow`, seit M54)

```ts
type FlowData = { rows: string[] };   // je Zelle: "." leer, "#" Wand, "a"–"j" Punkt dieser Farbe (jede Farbe genau zweimal)
type FlowState = { paths: Record<string, number[]> };  // Weg je Farbe als Zellindizes, von einem ihrer Punkte aus
type FlowMove = { color: string; path: number[] };     // der ganze neue Weg einer Farbe; leer = löschen
```

- 3–9 Felder je Seite, höchstens 10 Farben. **Ein Strich = ein Zug**, die kleinste Zugzahl ist also die Zahl der Farben
  (Stufen: bis 5 leicht, bis 7 mittel); bei Gleichstand entscheidet in der Rangliste die Zeit.
- **Gelöst**, wenn alle Farben verbunden sind **und** jedes Feld ohne Wand bedeckt ist. Die Zeile unter dem Brett zählt
  beides. Sind alle Farben verbunden, aber Felder leer, sagt sie das deutlich, und die leeren Felder sind markiert
  (`missingCells`).
- Ein Weg, der über andere läuft, kürzt sie bis vor das erste überdeckte Feld (wie in den bekannten Vorbildern).
- **Solver:** dynamische Programmierung über das „gebrochene Profil“. Die Felder werden zeilenweise gefüllt; von allem
  bisher Gefüllten zählen nur die offenen Wegenden, die in noch leere Felder führen, jedes mit seiner Farbe oder einer
  Paarnummer (der Weg hat noch keinen Punkt). Füllungen mit gleichem Profil lassen sich gleich fortsetzen, also bleibt
  eine davon. Das ist exakt: „unlösbar“ ist ein Beweis, und nebenbei fällt ab, ob es **genau eine Lösung** gibt
  (`hasUniqueSolution`). Zehn Profile zählen als ein Suchknoten, weil sie viel billiger sind als Zustände der anderen
  Solver. So bleiben die gemessenen 9×9-Bretter unter dem Limit des Servers (höchstens 0,3 s); 10×10 brauchte bis zu 2 s,
  deshalb ist bei 9 Schluss. Gegen vollständiges Durchprobieren auf kleinen Brettern getestet.
- **Ab einem Zustand:** Zuerst bleiben die fertigen Wege stehen; geht das nicht auf, wird das ganze Brett neu gelöst. Die
  Zugzahl ist dann nicht immer die kleinstmögliche, für einen Hinweis reicht das.
- **Bedienung:** Ziehen von einem Punkt oder einem gezeichneten Weg aus; zurückfahren kürzt, übersprungene Felder füllt
  `strokeTowards`. Während des Ziehens ändern sich nur die `d`-Attribute der Wege; vor dem Zug werden sie
  zurückgesetzt, damit lit-html seinen Stand vorfindet. Tastatur: Enter nimmt auf, Pfeile zeichnen, Enter setzt ab,
  Escape bricht ab.
- **Farben** gehören zu den Regeln (`FLOW_COLORS`, `themeFixed` wie beim Laser). Die Punkte tragen Buchstaben, Farbe ist
  also nie der einzige Unterschied.
- **Editor:** „Punkt“ setzt den fehlenden zweiten Punkt oder beginnt die nächste freie Farbe. „Zufälliges Brett“
  verändert einen Weg durch alle Felder zufällig (Backbite) und schneidet ihn in Stücke; es ist also immer lösbar. Bis
  7×7 wird bis zu 40-mal nach einem Brett mit nur einer Lösung gesucht.

### Farbgläser (`watersort`, seit M61)

```ts
type WaterData = { size: number; glasses: string[] };  // Portionen je Glas; je Glas von unten nach oben ein Buchstabe "a"–"j"
type WaterState = { glasses: string[] };
type WaterMove = { from: number; to: number };          // umgießen
```

- 3–12 Gläser mit 2–6 Portionen, höchstens 10 Farben. Eine Farbe darf auch mehrere Gläser füllen; ihre Portionen müssen
  aber ganze Gläser ergeben. Gegossen wird in ein leeres Glas oder auf dieselbe Farbe, immer so viel, wie passt. Ein
  fertiges Glas ist verkorkt: Aus ihm wird nicht mehr gegossen.
- **Gelöst**, wenn jedes Glas leer oder voll mit einer Farbe ist. Geht kein Zug mehr, sagt es die Zeile unter dem Brett.
- **Solver:** A* mit der kleinsten Zahl an Zügen. Untere Schranke: Ein Zug verbindet höchstens zwei Farbstücke, dazu
  kommt ein Zug für jede Farbe, die noch in keinem Glas ganz unten liegt, aber eins braucht. Die Reihenfolge der Gläser
  zählt nicht (sortierter Schlüssel). Zehn Farben zu je sechs Portionen brauchten gemessen höchstens 0,1 s. Gegen
  Breitensuche auf kleinen Rätseln getestet, auch mitten im Spiel.
- **Bedienung:** erstes Tippen hebt ein Glas an, zweites gießt; Ziehen von Glas zu Glas geht auch. Welches Glas angehoben
  ist, steht nicht im Zustand, sondern im Renderer und gilt nur für genau diesen Zustand.
- **Farben** gehören zu den Regeln (`WATER_COLORS`), jede Portion trägt einen Buchstaben.
- **Core:** `gridEditor` kann seitdem ohne Breite/Höhe auskommen (`size` ist optional, eigene Zahlen über `settings`) und
  Werkzeuge mit Farbpunkt statt Symbol zeigen (`swatch`).

### Sudoku (`sudoku`, seit M62)

```ts
type SudokuData = { rows: string[] };                    // 4, 6 oder 9 Zeilen; "1"–"9" = Vorgabe, "." = leer
type SudokuState = { cells: string; notes: number[] };   // Ziffern wie rows, aneinandergehängt; Notizen als Bits (1 << Ziffer)
type SudokuMove = { cell: number; digit: number; note?: true };  // 0 leert das Feld; note schaltet eine Notiz um
```

- Größen 4 (Kästen 2×2), 6 (3×2) und 9 (3×3). `validate` verlangt **genau eine Lösung**, wie beim Nonogramm.
- Eine gesetzte Ziffer entfernt sich aus den Notizen derselben Zeile, Spalte und desselben Kastens. Doppelte Ziffern
  werden rot und unterstrichen; ob eine Ziffer zur Lösung passt, verrät das Brett nicht. Die Rangliste zählt die Zeit.
- **Suche** (`search`): probiert immer dort weiter, wo am wenigsten Möglichkeiten bleiben (Feld oder Ziffer), und zählt
  bis zu zwei Lösungen. Nach 20 000 Schritten gibt sie auf (`too-hard`); auch Gitter mit 17 Vorgaben bleiben darunter.
- **Hinweise** (`solve`): zuerst falsche Ziffern berichtigen, dann in einer Reihenfolge, die man selbst finden könnte.
- **Stufe** (`measure`): Leicht = einzelne Ziffern reichen (nur ein Platz oder nur eine Ziffer möglich), Mittel = dazu
  Überschneidungen von Zeile/Spalte und Kasten sowie Paare, Schwer = alles darüber hinaus.
- **Core:** Neu ist `PuzzleRules.measure`. Ein Typ damit beurteilt seine Stufe selbst; die Länge von `solve` gilt dann
  nirgends als kleinste Zugzahl (`minMovesOf` und `measuredLevel` in `core/difficulty.ts`, auch auf dem Server).
  `gridEditor` zeigt Werkzeuge mit `big` als große Beschriftung.
- **Bedienung:** Feld wählen, dann Ziffer; dieselbe Ziffer noch einmal leert es. Tastatur: Pfeile, Ziffern, mit Umschalt
  als Notiz, Entf, N für Notizen. Das gewählte Feld steht nicht im Zustand; Hinweis, Rückgängig und Wiederholen wählen
  das Feld, das sich geändert hat.
- **Editor:** „Vorgaben ergänzen“ sucht eine zufällige Lösung zu den vorhandenen Ziffern und fügt nur so viele hinzu, wie
  für die Eindeutigkeit nötig sind. Bleiben nur wenige Felder offen, umrahmt er die, in denen sich zwei Lösungen
  unterscheiden.

### Geheimschrift (`cipher`, seit M63)

```ts
type CipherData = {
  text: string;                          // wie geschrieben, höchstens 400 Zeichen
  kind: "shift" | "letters" | "signs";   // verschobenes Alphabet, vertauschte Buchstaben, Geheimzeichen
  key: string;                           // Geheimbuchstabe zu jedem Klarbuchstaben A–Z
  given: string;                         // von Anfang an verratene Klarbuchstaben
};
type CipherState = { guess: string };    // Klarbuchstabe zu jedem Geheimbuchstaben A–Z, "." = offen
type CipherMove = { cipher: string; plain: string } | { shift: number };
```

- Gespielt wird nur mit A–Z: `plainLetters` (`core/letters.ts`) schreibt Umlaute aus (Ä = AE) und lässt andere Akzente
  weg; Satzzeichen und Ziffern bleiben lesbar.
- **Der Schlüssel steht in den Daten**, sonst gingen weder Prüfung noch Hinweise noch Remix. Geheim ist der Text also
  nicht vor jemandem, der die Daten liest.
- **Stufe** (`measure`): leicht = verschobenes Alphabet oder höchstens 8 offene Buchstaben; mittel = mindestens fünf
  Zeichen Text je offenem Buchstaben (dann hilft die Häufigkeit) oder höchstens 12 offene; sonst schwer.
- **Bedienung:** Zeichen wählen, dann Buchstabe; danach springt die Wahl zum nächsten offenen Zeichen. Die Buchstaben
  A–Z liegen als eigene Tasten unter dem Text (`ui/components/letter-pad.ts`), damit keine Handytastatur ihn verdeckt.
- **Escape-Raum:** Neu ist `PuzzleRules.texts`: Texte, die man durch das Lösen erfährt. `hiddenCodes` sucht Schlosscodes
  auch dort.
- **Theme-Rollen** der Typen ab M63 stehen nicht in der Tabelle unter „Rätsel-Themes“, sondern hier: `board` Papier,
  `line` Linien, `piece` Geheimschrift, `figure` eigene Buchstaben.

### Wortsuche (`wordsearch`, seit M64)

```ts
type WordSearchData = {
  rows: string[];                                               // A–Z; "." = leer (nur mit Lösungswort)
  words: { text: string; x: number; y: number; dir: number }[]; // Text wie geschrieben, Platz im Gitter, Richtung 0–7
  secret?: string;                                              // Lösungswort aus den übrigen Buchstaben
  draft?: { list: string; level: 1 | 2 | 3 };                   // nur Editor: Liste wie getippt, erlaubte Richtungen
};
type WordSearchState = { found: ([from, to] | null)[] };
type WordSearchMove = { from: number; to: number };             // Strich vom ersten zum letzten Feld, auch umgekehrt
```

- 5–14 Felder je Seite, 2–20 Wörter mit mindestens 3 Buchstaben. Kein Wort darf in einem anderen stecken, sonst stünde
  es zweimal da. Ein Strich zählt überall, wo das Wort steht.
- **Verstecken** (`hide`): lange Wörter zuerst, an zufälligen Stellen, gern mit gemeinsamen Buchstaben. Ohne Lösungswort
  füllen Buchstaben der Wörter den Rest; mit Lösungswort stehen dessen Buchstaben der Reihe nach in freien Feldern und
  der Rest bleibt leer. `findProblems` prüft das nach. Jede Änderung im Editor verteilt neu.
- **Stufe** (`measure`): nur rechts und unten leicht, auch schräg mittel, auch rückwärts schwer.
- **Bedienung:** Ziehen rastet in den acht Richtungen ein (`snap`); oder ersten und letzten Buchstaben antippen.
- **Theme-Rollen:** `board` Gitter, `figure` Buchstaben, `accent` Markierung.

### Zelte & Bäume (`tents`, seit M65)

```ts
type TentsData = { rows: string[]; across: number[]; down: number[] }; // "T" = Baum, "." = Wiese; Zelte je Zeile und Spalte
type TentsState = { cells: string };                                   // dazu "A" = Zelt, "x" = als Wiese markiert
type TentsMove = { cells: number[]; mark: "." | "A" | "x" };           // ein Strich über mehrere Felder ist ein Zug
```

- 4–12 Felder je Seite. Neben jeden Baum (nicht schräg) gehört ein eigenes Zelt; Zelte berühren sich auch schräg nicht.
  `validate` verlangt **genau eine Lösung**. Im Entwurf stehen die Zelte des Autors als `A` in `rows`; `validate` lässt
  sie weg, ein Remix holt sie sich aus der Lösung zurück (`draftOf`).
- **Solver** (`analyze`): Er schließt so lange, bis nichts mehr folgt, und rät erst dann beim Baum mit den wenigsten
  Plätzen. Ob jedes Zelt seinen eigenen Baum hat, prüft am Ende eine Zuordnung (`paired`). Gegen vollständiges
  Durchprobieren auf 4×4 getestet.
- **Stufe** (`measure`): leicht = ein Blick auf einen Baum oder eine Reihe reicht; mittel = man muss die Möglichkeiten,
  eine Reihe zu füllen, vergleichen; schwer = darüber hinaus.
- **Bedienung:** Tippen wechselt Zelt → Wiese → leer; Ziehen markiert Wiese, langes Drücken oder Rechtsklick auch.
- **Core:** `ui/components/cell-board.ts` ist seitdem die gemeinsame Tippschicht für Felderbretter (Tippen, Ziehen,
  langes Drücken, Pfeiltasten); `gridEditor` kann mit `margin` Platz für Zahlen am Rand lassen; `CONFLICT_COLOR` liegt in
  `core/puzzle-theme.ts`, Zufall mit Startwert in `core/random.ts`.
- **Theme-Rollen:** `board` Wiese, `line` Linien, `wall` Bäume, `figure` Zahlen, `piece` Zelte, `accent` markierte Wiese.

### Schiebepuzzle (`sliding`, seit M66)

```ts
type SlidingData = {
  width: number; height: number;   // 3–5
  start: number[];                 // Kachel je Feld, 0 = Lücke
  image?: ImageRef;                // Foto statt Zahlen (core/images.ts)
  numbers?: true;                  // Zahlen auf dem Foto
};
type SlidingState = { tiles: number[] };
type SlidingMove = { cell: number };  // diese Kachel und alle dazwischen rutschen zur Lücke; zählt als ein Zug
```

- `validate` prüft über die Parität der Anordnung, ob das Brett lösbar ist (`solvable`, gegen alle Stellungen von 3×2
  getestet). Der Editor mischt durch echte Züge, unlösbare Bretter entstehen dort also nicht.
- **Solver:** Der kürzeste Weg ist bei großen Brettern viel zu teuer. `solve` geht vor wie ein Mensch: erst die oberen
  Zeilen, dann die linken Spalten, jede Kachel auf dem kürzesten Weg, der Fertiges stehen lässt, am Ende die letzten
  2×3 zusammen; ab 14 Zügen vor dem Ziel den kürzesten Weg. Das klappt immer (höchstens einige Millisekunden) und ist von jedem Zustand aus die Fortsetzung
  desselben Wegs. Weil er nicht der kürzeste ist, gibt es `measure` und damit keine kleinste Zugzahl. Die Rangliste
  zählt trotzdem Züge.
- **Stufe:** nach der Länge dieses Wegs, bis 20 leicht, bis 60 mittel.
- **Foto:** Es wird mittig zugeschnitten; jede Kachel zeigt ihren Ausschnitt. Fehlt es (Teilen-Link, Kartenvorschau),
  stehen Zahlen darauf. Bildauswahl und Anzeige teilt sich der Typ mit dem Quiz (`ui/components/image-field.ts`).
- **Theme-Rollen:** `board` Brett, `line` Rahmen, `piece` Kacheln.

### Binairo (`binairo`, seit M67)

```ts
type BinairoData = { rows: string[] };                       // 4, 6, 8, 10 oder 12 Zeilen; "0" = Sonne, "1" = Mond, "." = leer
type BinairoState = { cells: string };
type BinairoMove = { cell: number; sign: "0" | "1" | "." };
```

- Nie drei gleiche nebeneinander, in jeder Zeile und Spalte gleich viele von beiden, keine zwei Zeilen und keine zwei
  Spalten gleich. `validate` verlangt **genau eine Lösung**.
- **Solver** (`search`): erst was man auf einen Blick sieht (neben einem Paar, zwischen zwei gleichen, ein Zeichen ist
  aufgebraucht), dann der Vergleich aller Möglichkeiten, eine Reihe zu füllen, zuletzt Raten. Danach richtet sich die
  **Stufe**: leicht, mittel, schwer. Gegen vollständiges Durchprobieren auf 4×4 und 6×6 getestet.
- **Editor:** `complete` nimmt aus einer zufälligen Lösung alles weg, was nicht nötig ist; höchstens so schwer wie
  gewünscht. 12×12 dauert gemessen bis zu einer halben Sekunde.
- **Theme-Rollen:** `board` Gitter, `line` Linien, `wall` Rahmen und Vorgaben, `figure` Monde, `accent` Sonnen.

### Minensuche (`mines`, seit M68)

```ts
type MinesData = { rows: string[]; start: number };          // "*" = Mine, "." = frei; start: von Anfang an offenes Feld
type MinesState = { cells: string };                         // "." verdeckt, "o" offen, "f" Flagge, "x" getroffene Mine
type MinesMove = { cell: number; act: "open" | "flag" };     // open auf einer offenen Zahl deckt ihre Nachbarn auf
```

- 5–12 Felder je Seite, höchstens die Hälfte Minen. Die Minen stehen im Dokument; geheim sind sie nur für den, der
  nicht hineinschaut.
- **Ohne Raten:** `validate` verlangt, dass sich vom Startfeld aus jedes freie Feld erschließen lässt. `findSafe` sieht
  dabei nur, was auch Spieler sehen: 1. eine Zahl allein, 2. zwei Zahlen im Vergleich, 3. alle Möglichkeiten, die Minen
  zu verteilen, samt ihrer Gesamtzahl. Danach richtet sich die **Stufe**. Schritt 3 ist exakt: Gegen vollständiges
  Durchprobieren auf 5×5 getestet, findet er immer ein sicheres Feld, wenn es eines gibt.
- Eine getroffene Mine beendet den Versuch (`x`); weiter geht es mit Rückgängig oder Neustart, Hinweise gibt es dann nicht.
- **Bedienung:** Umschalter „Aufdecken/Flagge“, dazu langes Drücken und Rechtsklick für Flaggen.
- **Theme-Rollen:** `board` offene Felder, `line` Linien, `wall` Minen, `figure` Zahlen, `piece` verdeckte Felder.

### Ein Strich (`onestroke`, seit M69)

```ts
type Line = [from: number, to: number, oneWay?: 1];          // Punkte: y * width + x
type OneStrokeData = { width: number; height: number; lines: Line[] };
type OneStrokeState = { path: number[] };                    // besuchte Punkte
type OneStrokeMove = { to: number };                         // der vorletzte Punkt nimmt die letzte Linie zurück
```

- Raster 2–7 Punkte je Seite, 3–48 Linien. Eine Linie hält an jedem Rasterpunkt, über den sie geht (`pointsBetween`);
  deshalb können sich zwei Linien nie überdecken. Kreuzungen ohne Punkt sind erlaubt.
- **Solver:** Ohne Einbahnstraßen entscheidet die Regel von Euler (zusammenhängend, höchstens zwei Punkte mit ungerade
  vielen Linien) in jedem Schritt sofort; mit ihnen ist sie nur notwendig, dann wird mit Merken von Sackgassen gesucht
  (höchstens 20 000 Schritte). Hinweise nehmen so wenige Linien wie möglich zurück.
- **Stufe** nach der Zahl der Linien, Einbahnstraßen zählen dreifach. Bestenliste nach Zeit, weil jede Lösung gleich
  viele Züge hat.
- **Theme-Rollen:** `board` Hintergrund, `line` Linien, `figure` Punkte, `piece` Stift.

### Türme von Hanoi (`hanoi`, seit M70)

```ts
type Position = string;                                      // je Scheibe ihr Stab, von der kleinsten an, z. B. "0002"
type HanoiData = { pegs: number; start: Position; goal: Position };
type HanoiState = { discs: Position };
type HanoiMove = { from: number; to: number };               // oberste Scheibe von Stab zu Stab
```

- 3–4 Stäbe, 2–7 Scheiben; Start und Ziel sind frei. Die Schreibweise kennt keine unerlaubten Stapel, und jede Stellung
  ist von jeder anderen aus erreichbar: Ungültig ist nur Start = Ziel.
- **Solver:** Breitensuche über höchstens 4⁷ = 16 384 Stellungen, also immer die kürzeste Lösung. Bestenliste nach Zügen.
- **Bedienung:** wie beim Wasser-Sortieren, erst anheben, dann ablegen; Ziehen geht auch. Das Ziel steht als kleines Bild
  daneben. Eine Scheibe, die nicht passt, bleibt angehoben.
- **Theme-Rollen:** `board` Hintergrund, `wall` Stäbe, `piece` Scheiben.

### Brücken (`bridges`, seit M71)

```ts
type BridgesData = { rows: string[] };                       // "1"–"8" = Insel, "." = Wasser
type BridgesState = { bridges: string };                     // je Verbindung 0, 1 oder 2 (Reihenfolge: linksOf)
type BridgesMove = { link: number };                         // eine Brücke mehr, nach der höchsten Zahl wieder keine
```

- 5–11 Felder je Seite, mindestens drei Inseln, keine zwei direkt nebeneinander. `linksOf` leitet aus dem Brett alle
  Verbindungen ab; eine Verbindung ist gesperrt, solange eine kreuzende Brücken hat.
- **Genau eine Lösung:** Der Solver grenzt je Verbindung die mögliche Zahl der Brücken ein (Summen, Kreuzungen,
  Zusammenhang) und probiert erst dann; er sucht bis zu zwei Lösungen. Bei zweien markiert der Editor die Unterschiede.
- **Stufe** (`stepsOf`): 1 = Zählen an einzelnen Inseln genügt, sonst nach der Zahl der Stellen, an denen man eine Brücke
  in Gedanken ausprobieren muss. „Zufällige Inseln“ nimmt das schwerste von 20 Brettern.
- **Theme-Rollen:** `board` Wasser, `line` mögliche Wege, `figure` Inseln, `piece` Brücken, `done` fertige Inseln.

### Rundweg (`loop`, seit M72)

```ts
type LoopData = { rows: string[]; area?: string[] };         // "0"–"3" oder "."; area nur im Editor
type LoopState = { edges: string };                          // je Kante "." offen, "-" Linie, "x" sicher leer
type LoopMove = { edge: number; to: "." | "-" | "x" };
```

- 4–10 Kästchen je Seite. `shapeOf` nummeriert die Kanten (erst waagerechte, dann senkrechte) und kennt die Kanten jedes
  Kästchens und jeder Ecke. Gelöst ist, wenn alle Zahlen stimmen und die Linien einen einzigen Ring bilden; Kreuze sind
  nur Notizen.
- **`area`** ist die im Editor ausgemalte Form. Ihr Rand ist die Lösung; `numbersFor` rechnet die Zahlen dazu aus und
  nimmt überflüssige weg. `validate` lässt sie weg, sie verlässt das Gerät also nie.
- **Genau eine Lösung:** Der Solver folgert aus Zahlen, aus Ecken (zwei Linien oder keine) und daraus, dass sich der Weg
  nicht zu früh schließen darf, und probiert erst dann. Gegen alle 9 349 Ringe auf 4×4 getestet.
- **Stufe** nach der Zahl der Kanten, die man in Gedanken ausprobieren muss (`stepsOf`).
- **Bedienung:** Es zählt immer die nächste Kante unter dem Finger, dadurch sind die Tippflächen groß; Ziehen zeichnet
  entlang der Kanten.
- **Theme-Rollen:** `board` Hintergrund, `line` Raster und Kreuze, `figure` Zahlen, `piece` Weg.

### Rechen-Sudoku (`kenken`, seit M73)

```ts
type KenKenData = {
  cages: string[];                                           // je Feld der Buchstabe seines Käfigs: a, b, c … in Lesereihenfolge
  clues: string[];                                           // je Käfig "12+", "2-", "24*", "3/"; ein einzelnes Feld nur "4"
  solution?: string[];                                       // nur im Editor: Ziffern, aus denen die Ergebnisse stammen
};
```

- 3–7 Zahlen, Käfige aus bis zu fünf zusammenhängenden Feldern; „-“ und „/“ nur mit zwei Feldern.
- **Editor:** Hinter dem Rätsel steht immer eine Lösung, aus der die Ergebnisse ausgerechnet werden; lösbar ist es damit
  von selbst, nur die Eindeutigkeit ist zu prüfen. Beim Remixen kommt sie aus dem Solver. `validate` lässt sie weg.
- **Gemeinsam mit Sudoku und Kakuro:** `core/digit-grid.ts` (Eingaben und Notizen), `ui/components/digit-board.ts` (Brett,
  Ziffernblock, Tastatur, Farben) und mit Kakuro `core/digit-solver.ts` (mögliche Ziffern je Feld, Zeilen und Spalten ohne
  Wiederholung, Gruppen mit Ergebnis; sucht bis zu zwei Lösungen).
- **Stufe** nach Größe und danach, wie oft man eine Ziffer in Gedanken ausprobieren muss.
- **Theme-Rollen:** `board` Gitter, `line` Linien, `piece` Käfige und Ergebnisse, `figure` eigene Ziffern.

### Kakuro (`kakuro`, seit M74)

```ts
type KakuroData = {
  rows: string[];                                            // "#" schwarz, "." weiß, "1"–"9" weiß mit gezeigter Ziffer
  across: number[]; down: number[];                          // Summen der Reihen ab zwei Feldern, in Lesereihenfolge
  solution?: string[];                                       // nur im Editor: Ziffern, aus denen die Summen stammen
};
```

- 4–9 Felder je Seite, die erste Zeile und Spalte sind schwarz (dort stehen Summen). `runsOf` leitet die Reihen aus dem
  Muster ab.
- **Editor:** Man malt nur das Muster; die Ziffern dahinter sucht der Editor und rechnet die Summen aus. `complete`
  („Eindeutig machen“) ändert immer eine Ziffer, die nach allen Folgerungen noch offen ist, und behält die Änderung, wenn
  danach weniger offen ist. Gelingt es so nicht, zeigt es einzelne Ziffern.
- **Solver und Brett** wie beim Rechen-Sudoku (`core/digit-solver.ts`, `ui/components/digit-board.ts`); lange Reihen
  rechnet er über die Menge der benutzten Ziffern statt über alle Reihenfolgen.
- **Stufe** nach der Zahl der offenen Felder, eine mehr, wenn man irgendwo eine Ziffer ausprobieren muss.
- **Theme-Rollen:** `board` weiße Felder, `line` Linien, `wall` schwarze Felder, `piece` Vorgaben, `figure` eigene Ziffern.

### Logikgatter (`gates`, seit M75)

```ts
type Gate = { type: "and" | "or" | "xor" | "nand" | "nor" | "not"; from: number[] }; // from: Schalter oder früheres Gatter
type GatesData = { switches: number; gates: Gate[]; lamps: { from: number; on: boolean }[]; dark?: true };
type GatesState = { on: string };                            // je Schalter "0" oder "1"
type GatesMove = { switch: number };                         // umlegen
```

- 2–8 Schalter, 1–14 Gatter, 1–4 Lampen, höchstens 6 Gatter hintereinander. Quellen sind durchnummeriert: erst die
  Schalter, dann die Gatter. Ein Gatter kennt nur frühere, dadurch gibt es keine Kreise.
- **Lampen** sollen leuchten oder (durchgestrichen) dunkel bleiben. Mit `dark` zeigen Gatter und
  Leitungen keinen Strom, nur das erste Stück Leitung unter einem eingeschalteten Schalter leuchtet.
- **Solver:** probiert alle höchstens 256 Stellungen und nimmt die mit den wenigsten Umschaltungen; Bestenliste nach
  Zügen. **Stufe** nach Zahl der Gatter, Seltenheit der Lösungen und `dark`.
- **Bild:** `layout.ts` ordnet die Schaltung in Zeilen (jedes Gatter unter seinen Eingängen) und sortiert sie, damit sich
  wenige Leitungen kreuzen. Leitungen, die eine Zeile überspringen, bekommen dort einen eigenen Platz.
- **Bedienung:** Schalter im Bild oder als große Knöpfe darunter. Der Editor ist ein Formular mit Auswahllisten statt
  frei verlegter Leitungen, das geht auch am Handy und mit der Tastatur.
- **Theme-Rollen:** `board` Hintergrund, `line` Leitungen, `wall` Gatter, `figure` Beschriftung, `piece` Schalter,
  `accent` Strom und Licht, `target` Lampen.

### Fehlersuchbild (`differences`, seit M76)

```ts
type DifferencesData =
  | { format: "landscape" | "square" | "portrait"; scene: Thing[] }                             // gezeichnet
  | { format: …; left?: ImageRef; right?: ImageRef; spots: { x: number; y: number; r: number }[] }; // Fotos
type Thing = { shape: Shape; x: number; y: number; size: number; color: number; change?: "gone" | "new" | "color" | "size" | "turn" };
type DifferencesState = { found: number[]; miss?: [number, number] };
type DifferencesMove = { x: number; y: number };             // antippen
```

- Koordinaten in Bildeinheiten: quer 1000 × 750, Quadrat 1000 × 1000, hoch 750 × 1000. Fotos werden auf das Format
  zugeschnitten. Höchstens 12 Unterschiede.
- **Gezeichnete Szene:** `change` sagt, was rechts anders ist; daraus ergeben sich die Stellen. Die Zeichnungen stehen in
  `scene.ts`, `edit.ts` (`randomScene`) lost Szenen aus, in denen sich nichts berührt.
- **Fotos** laufen wie beim Quiz über `imageKeys` und brauchen beide einen Alternativtext. In Teilen-Links fehlen sie, dann
  steht dort der Alternativtext.
- **Zug:** Jeder Tipp zählt, auch ein falscher; Bestenliste nach Zügen, damit wildes Tippen nichts bringt. Ein Tipp gilt
  mindestens 65 Einheiten um die Mitte einer Stelle (rund 22 px am Handy). Schon Gefundenes noch einmal antippen zählt nicht.
- **Solver:** die noch fehlenden Stellen der Reihe nach. **Stufe** nach der Zahl der Unterschiede (bis 5, bis 8, mehr).
- **Tastatur:** Pfeiltasten bewegen ein Fadenkreuz (mit Umschalt schneller), Eingabe tippt an.
- **Theme-Rollen:** `board` Himmel, `line` Rahmen, `wall` Boden, `accent` Fadenkreuz, `done` Gefundenes; die Farben der
  Dinge sind fest, weil sie Teil des Rätsels sind.

### Kreuzworträtsel (`crossword`, seit M77)

```ts
type Word = { answer: string; clue: string; x: number; y: number; down?: true }; // answer wie getippt, im Gitter nur A–Z
type CrosswordData = {
  words: Word[];
  solution?: { text: string; cells: number[] };              // Lösungswort und seine Felder
  draft?: { items: { answer: string; clue: string }[]; size: number; solution: string }; // nur im Editor
};
type CrosswordState = { cells: string };                     // je Feld ein Buchstabe oder "."
type CrosswordMove = { cell: number; letter: string };       // "" = leeren
```

- Das Gitter steht nicht in den Daten, es ergibt sich aus den Wörtern (`gridOf`, `sizeOf`). `parseDraft` prüft, dass
  Kreuzungen stimmen und nirgends zufällig etwas anderes zu lesen ist; `validate` auch, dass alles zusammenhängt.
- 2–25 Wörter mit 2–15 Buchstaben, Gitter bis 15 × 15. Umlaute werden ausgeschrieben (`core/letters.ts`).
- **Anordnen (`edit.ts`):** 60 Versuche (bis 240, solange ein Wort übrig bleibt), jeweils lange Wörter zuerst, immer an der Stelle mit vielen Kreuzungen und wenig
  Wachstum; das beste Gitter gewinnt. Beim Weiterschreiben behalten Wörter ihren Platz, solange das geht. `movePlace` setzt
  ein einzelnes Wort an die nächste passende Stelle.
- **Solver:** erst falsche Buchstaben, dann fehlende Wort für Wort. Bestenliste nach Zeit. **Stufe** nach Zahl der Felder
  (bis 30, bis 65, mehr); wie schwer die Fragen sind, kann niemand ausrechnen.
- **Bedienung:** gewähltes Feld und Richtung gehören nicht zum Zustand; `renderPlay` zeichnet sich dafür mit `ref` und
  `render` selbst neu. Lösungswort und Antworten gehen über `texts` als Codes in Escape-Räume ein.
- **Theme-Rollen:** `board` Felder, `line` Linien, `wall` Hintergrund, `figure` Buchstaben, `accent` Auswahl, `target`
  Lösungswort.

### Zuordnen & Sortieren (`sorting`, seit M78)

```ts
type SortingData = { task: string; mistakes?: number } & (   // mistakes = erlaubte Fehler, ohne Angabe beliebig viele
  | { mode: "pairs"; pairs: [string, string][] }
  | { mode: "order"; items: string[] }                       // in der richtigen Reihenfolge
  | { mode: "groups" | "hidden"; groups: { name: string; items: string[] }[] });
type SortingState = { done: number[]; mistakes: number; wrong?: number[] }; // wrong = letzter Versuch, wenn er falsch war
type SortingMove = { pick: number[] };                       // ein Versuch, siehe unten
```

- **Versuch:** `pairs` [links, rechts], `order` [Begriff, der als Nächstes kommt], `groups` [Begriff, Gruppe], `hidden`
  alle Begriffe einer Gruppe. Begriffe sind über alle Gruppen durchgezählt. Jeder Versuch ist ein Zug, auch ein falscher;
  Bestenliste nach Zügen. Kein Rückgängig, sonst wäre Raten umsonst. Was zuletzt übrig bleibt, löst sich von selbst,
  außer bei `groups`.
- **Verborgene Gruppen** sind alle gleich groß; ihr Name erscheint erst, wenn sie gefunden sind.
- Mehr Fehler als erlaubt: Es geht nur noch mit Neustart weiter, der Solver meldet „unlösbar“.
- 2–12 Paare, 3–12 Begriffe in einer Reihe, 2–8 Gruppen mit je höchstens 12 und zusammen 40 Begriffen. Gleiche Begriffe
  (ohne Groß/Klein) sind nicht erlaubt, weil die Lösung sonst nicht eindeutig wäre.
- **Mischen (`shownOrder`):** aus den Begriffen selbst, also für alle gleich und nie schon richtig. Die Lösung steht wie
  bei Kreuzworträtseln lesbar in den Daten.
- **Solver:** das Fehlende der Reihe nach, für Hinweise. **Stufe** nach der Zahl der Begriffe; `hidden` ist nie leicht.
- **Bedienung:** Alles sind Knöpfe, auch für Tastatur und Screenreader. Die Auswahl gehört nicht zum Zustand,
  `renderPlay` zeichnet sich dafür wie das Kreuzworträtsel selbst neu. Im Editor nimmt ein Wechsel der Spielart die Begriffe mit.
- `texts` enthält bei `order` auch alle Begriffe am Stück, damit sortierte Ziffern als Schlosscode im Escape-Raum gelten.
- **Theme-Rollen:** `board` Hintergrund, `line` Rahmen, `figure` Schrift, `accent` Auswahl, `done` Gefundenes; Fehler
  bleiben rot (`CONFLICT_COLOR`).

### Roboter programmieren (`robot`, seit M79)

```ts
type RobotData = {
  width: number; height: number;                             // 3–10
  cells: string;                                             // Zeile für Zeile: "." frei, "#" Mauer, "G" Ziel
  start?: { x: number; y: number; dir: "N" | "E" | "S" | "W" }; // fehlt nur in Entwürfen
  slots: [number, number, number];                           // Plätze: Hauptprogramm 1–12, P1 und P2 0–8 (0 = gibt es nicht)
};
type RobotState = { program: [string, string, string]; ran: boolean }; // Befehle F, L, R, 1, 2
type RobotMove = { part: number; at: number; command: "F" | "L" | "R" | "1" | "2" | "" } | { run: true }; // einfügen, "" = entfernen
```

- **Ablauf (`runProgram`):** `1` und `2` rufen P1 und P2 auf, danach geht es hinter dem Aufruf weiter; ruft sich ein
  Unterprogramm selbst auf, wiederholt es sich. Mauer und Rand brechen ab. Der Roboter hält beim letzten Ziel an. Nach 400
  Schritten gilt das Programm als endlos.
- **Gelöst** erst nach dem Start. Jede Änderung setzt `ran` zurück. Bestenliste nach Zügen (Befehle und Starts, ohne
  zurückgenommene), das Ziel ist also das kürzeste Programm.
- **Fahrt:** `renderPlay` spielt sie erst ab und meldet den Zug `run` am Ende, sonst stünde „Gelöst“ schon vorher da.
  Laufende Fahrt und Schreibmarke gehören nicht zum Zustand; Rückgängig, Neustart und Hinweis brechen die Fahrt ab. Lange
  Fahrten laufen schneller, damit keine viel länger als zehn Sekunden dauert.
- **Solver:** ohne Unterprogramme Breitensuche über Feld, Richtung und besuchte Ziele. Sonst lässt er ein noch leeres
  Programm laufen und probiert an jeder leeren Stelle alle Befehle, mit immer mehr Befehlen insgesamt; der erste Fund ist
  der kürzeste (gegen vollständiges Durchprobieren getestet). Große Rätsel gibt er auf („aborted“). Ein Hinweis
  ergänzt das angefangene Programm oder schreibt es um, notfalls ohne Unterprogramme.
- **Stufen:** bis 7 Züge leicht, bis 10 mittel.
- **Bedienung:** Befehle kommen an die Schreibmarke; ein Tipp auf einen Befehl setzt sie dahinter, ein Tipp auf den Namen
  des Programmteils an den Anfang. Tasten: Pfeil hoch, links, rechts, `1`, `2`, Rücktaste, Eingabe.
- **Theme-Rollen:** `board` Boden, `line` Linien, `wall` Mauern, `figure` Roboter, `accent` Spur, `target` Ziele, `done`
  besuchte Ziele.

### Einstein-Rätsel (`einstein`, seit M80)

```ts
type Item = [category: number, value: number];
type Clue = { a: Item; text?: string } & (                   // text = eigener Satz des Erstellers
  | { kind: "same" | "apart" | "next" | "left" | "before"; b: Item }
  | { kind: "at" | "not-at"; place: number });
type EinsteinData = {
  place: string; places: number;                             // z. B. "Haus"; 3–5
  categories: { name: string; values: string[] }[];          // 2–5 Merkmale, je Platz ein Wert
  clues: Clue[];                                             // höchstens 30
  arranged?: true;                                           // nur in Entwürfen, siehe unten
};
type EinsteinState = { marks: string };                      // je Merkmal, Platz und Wert "." offen, "x" ausgeschlossen, "o" gewählt
type EinsteinMove = { category: number; place: number; value: number; mark: "." | "x" | "o" };
```

- **Die Lösung wird nicht geteilt.** Im Editor (`arranged`) stehen die Werte in der Reihenfolge ihrer Plätze. `validate`
  sortiert sie nach dem Alphabet, passt die Hinweise an und lässt `arranged` weg; `arrange` stellt die Reihenfolge beim
  Remixen über den Solver wieder her. Sortiert wird nach Zeichencodes, damit Browser und Server dasselbe Ergebnis haben.
- **Hinweise:** zusammen, nicht zusammen, direkt neben, direkt links von, irgendwo links von, an Platz n, nicht an Platz n.
  Ohne eigenen Satz schreibt `sentence.ts` einen in der Sprache der App. Ob ein eigener Satz dasselbe sagt, kann niemand
  prüfen.
- **Solver (`solutions`):** je Wert eine Bitmaske möglicher Plätze; Hinweise und „jeder Platz einmal“ grenzen sie ein, dann
  wird geraten. Sucht höchstens zwei Lösungen, mit Grenze (3 000 Versuche). Gültig ist nur genau eine Lösung. Hinweise im
  Spiel folgen der Reihenfolge, in der sich die Plätze herleiten lassen.
- **Auslosen (`edit.ts`):** wahre Hinweise in zufälliger Reihenfolge, so viele wie nötig (Halbierung), danach fliegt jeder
  entbehrliche wieder hinaus. Höchstens rund 10 ms.
- **Stufe:** Tabelle mit mehr als 12 Feldern und Stellen, an denen man etwas annehmen muss, zählen je eine Stufe.
  Bestenliste nach Zeit.
- **Bedienung:** Feld antippen, darunter Werte wählen oder ausschließen; übrige Möglichkeiten stehen klein im Feld.
  Gelesene Hinweise lassen sich abhaken (nicht Teil des Zustands). Falsche Hinweise zeigt das Spiel erst, wenn alles
  ausgefüllt ist.
- `texts` liefert die Zeilen der Lösung, einzeln und am Stück, als Codes für Escape-Räume.
- **Theme-Rollen:** `board` Hintergrund, `line` Linien, `figure` Schrift, `accent` Auswahl; Fehler bleiben rot.

### Formen legen (`shapes`, seit M81)

```ts
type ShapesData = {
  figure: string[];                  // "#" gehört zur Figur, "." nicht; bis 10×10, 4–60 Quadrate
  pieces: string[];                  // 2–12 Teile, Zeilen mit "/" getrennt: "##./.##"; je höchstens 6 Quadrate
  flip: boolean;                     // Spiegeln erlaubt
  cut?: string[];                    // nur in Entwürfen: Zerlegung, ein Buchstabe je Teil, "#" = noch lose
};
type Placement = { x: number; y: number; turn: number };   // turn: Vierteldrehungen, 4–7 vorher gespiegelt
type ShapesState = { placed: (Placement | null)[] };
type ShapesMove = { piece: number; to: Placement | null };  // null = zurück in die Ablage
```

- **Die Lösung wird nicht geteilt.** `validate` lässt `cut` weg und schneidet leere Ränder ab. Jedes Teil steht in seiner
  alphabetisch ersten Drehung, große zuerst; das verrät nichts über seine Lage. Beim Remixen zerlegt `cutOf` die Figur
  über den Solver neu, das kann eine andere Lösung sein.
- **Gelöst**, wenn alle Teile liegen: Sie haben zusammen so viele Quadrate wie die Figur und überlappen nie.
- **Solver:** exakte Überdeckung, immer an der Zelle mit den wenigsten Möglichkeiten weiter; gleiche Teile werden gezählt
  statt vertauscht. Die zwölf Pentominos in 6×10 brauchen rund 20 ms, ausgeloste Rätsel höchstens etwa 100 ms, alle
  innerhalb des Server-Limits. Von einem angefangenen Brett aus bleiben passende Teile liegen; erst wird versucht, ein
  einziges Teil zurückzunehmen, dann mehrere.
- **Auslosen (`randomCut`):** 60 Versuche; behalten wird die Zerlegung mit den wenigsten winzigen, gleichen und
  überzähligen Teilen.
- **Stufe:** bis 5 Teile leicht, bis 8 mittel, darüber schwer. Bestenliste nach Zeit.
- **Bedienung:** Teil aus der Ablage ziehen (es rastet am nächsten passenden Platz ein) oder antippen und dann das Feld
  antippen; ein zweites Tippen dreht. Drehung in der Ablage, Auswahl und Ziehen gehören nicht zum Zustand. Ein liegendes
  Teil, das gedreht nicht mehr passt, geht in die Ablage zurück.
- **Theme-Rollen:** `board` Figur, `line` Linien, `piece` und `accent` Farben der Teile (Mischungen dazwischen); Umrisse
  trennen die Teile unabhängig von der Farbe.

### Code knacken (`mastermind`, seit M82)

```ts
type Try = { code: string; right: number; near: number };    // right: richtige Stelle, near: im Code, aber falsche Stelle
type MastermindData = {
  kind: "digits" | "letters" | "colors";
  signs: number;                                             // 4–10 verschiedene Zeichen, Farben höchstens 6
  length: number;                                            // 3–5 Stellen
  repeats: boolean;                                          // darf der Code Zeichen wiederholen? Versuche dürfen es immer
  tries: Try[];                                              // höchstens 10
  code?: string;                                             // nur in Entwürfen
};
type MastermindState = { entry: string; marks: string };     // "." = offen; marks je Stelle und Zeichen "x" = ausgeschlossen
type MastermindMove = { at: number; sign: string } | { at: number | null; out: string };  // null = an allen Stellen
```

- **Der Code wird nicht geteilt**, er folgt aus den Versuchen. In Entwürfen bewertet `parseDraft` die Versuche immer neu
  nach dem Code. Gültig ist nur ein Rätsel, zu dem genau ein Code passt und dessen Versuche den Code nicht schon enthalten.
- **Solver (`candidates`):** füllt Stelle um Stelle und bricht ab, sobald ein Versuch zu viele Treffer hat oder nicht mehr
  genug bekommen kann. Höchstens 100 000 Codes, also ohne Knotengrenze.
- **Auslosen:** Jeder gezogene Versuch soll etwa ein Drittel der möglichen Codes übrig lassen; die schärfsten Versuche
  ergäben kurze, aber zähe Rätsel. Danach fliegt jeder entbehrliche hinaus. Höchstens rund 0,2 s.
- **Stufe:** mehr als 1 500 mögliche Codes und das Vergleichen mehrerer Versuche zählen je eine Stufe. Bestenliste nach Zeit.
- **Farben** haben die Buchstaben des Farbschlosses (`RBGYOP`), dieselben Farbtöne und zusätzlich je eine Form.
  `texts` liefert den Code für Escape-Räume.
- **Theme-Rollen:** `board` Hintergrund, `line` Linien, `figure` Zeichen, `accent` Bewertung und Auswahl; Fehler bleiben rot.

### Zahnräder (`gears`, seit M83)

```ts
type Gear = { x: number; y: number; size: 1 | 2 | 3 };       // size = Radius in Feldern
type FixedGear = Gear & ({ kind: "drive" | "goal"; spin: 1 | -1 } | { kind: "fixed" });  // 1 = im Uhrzeigersinn
type GearsData = {
  width: number; height: number;                             // 3–10
  gears: FixedGear[];                                        // genau ein Antrieb, mindestens ein Ziel; höchstens 12
  axles: Point[];                                            // freie Achsen, höchstens 14
  stock: [number, number, number];                           // Vorrat je Größe, höchstens 6
};
type GearsState = { placed: string };                        // je Achse die Größe ihres Rads, "0" = leer
type GearsMove = { axle: number; size: 0 | 1 | 2 | 3 };      // 0 = abnehmen
```

- **Regeln:** Zwei Räder greifen ineinander, wenn ihr Abstand genau die Summe der Radien ist (auch schräg: 2 und 3 im
  3-4-5-Dreieck); dichter dürfen sie nicht stehen. Räder dürfen freie Achsen verdecken und über den Rand ragen. Hängen am
  Antrieb zwei benachbarte Räder mit gleicher Drehrichtung, klemmt alles.
- **Solver:** lässt den Räderzug vom Antrieb aus wachsen, den billigsten zuerst; was klemmt oder ein Ziel falsch herum
  dreht, fällt weg. Vom Start aus ist das Ergebnis minimal (gegen vollständiges Durchprobieren getestet), die Beispiele
  brauchen unter 1 ms. Mitten im Spiel kann ein Hinweis-Weg etwas länger sein, wenn zwei Räder die Plätze tauschen müssen.
- **Stufe:** bis 3 Räder leicht, bis 5 mittel. Bestenliste nach Zügen.
- **Auslosen (`randomize`):** baut einen zufälligen Räderzug, macht seine Enden zu Zielen und den Rest zu Achsen, dazu
  überzählige Achsen und Räder; von 24 Versuchen bleibt der mit den meisten nötigen Rädern.
- **Animation:** CSS-Drehung, Dauer proportional zum Radius. Alle Drehungen bekommen dieselbe Startzeit, sonst liefen die
  Zähne eines später gesetzten Rads ineinander. Mit `prefers-reduced-motion` stehen die Räder, Pfeile zeigen die Richtung.
- **Theme-Rollen:** `board` Grundplatte, `line` Linien, `wall` feste Räder, `piece` eigene Räder, `accent` Antrieb,
  `target` Ziele, `done` erreichte Ziele; Fehler bleiben rot.

### Nonogramm (`nonogram`, seit M22)

```ts
type NonogramData = {
  width: number; height: number;   // 3–15
  rows: number[][]; cols: number[][];  // Hinweise: Längen der gefüllten Blöcke je Zeile bzw. Spalte, [] = leer
  image?: string[];                // nur in Entwürfen: das gemalte Bild ("#"/"."); validate lässt es weg
};
type NonogramState = { cells: string };              // je Zelle "." offen, "#" gefüllt, "x" gekreuzt
type NonogramMove = { cells: number[]; mark: "#" | "x" | "." };  // ein Strich über eine Zeile oder Spalte
```

- **Nur die Hinweise** stecken im Link. Gelöst ist, wenn jede Zeile und Spalte genau ihre Hinweise zeigt (Kreuze zählen als leer).
- **Analyse** (`analyze`, Teil von `validate`): Ein Zeilenlöser bestimmt, welche Zellen alle Platzierungen eines Hinweises
  gemeinsam haben. Der Hinweis ist dabei ein kleiner Automat (Lückenzustand vor jedem Block, ein Zustand je Blockzelle);
  vorwärts und rückwärts erreichbare Zustände (Bitmasken, höchstens 17 Zustände) zeigen, welche Werte eine Zelle annehmen
  kann. Zeilen und Spalten werden bis zum Stillstand propagiert; bleibt etwas offen, wird geraten (Zelle mit den wenigsten
  offenen Nachbarn in Zeile und Spalte) und weitergesucht, bis zwei Lösungen gefunden sind oder 2 000 Rateschritte erreicht
  sind. Ergebnis: eindeutig (mit „geraten ja/nein“), mehrdeutig (mit zwei Lösungen), unlösbar oder abgebrochen.
  `validate` verlangt „eindeutig“; die Grenze ist fest, also urteilen Editor, App und Server gleich. Pro Datenobjekt gecacht.
- Kein `solve` und keine `levels`: Es gibt keinen Zugzähler (`controls.moves: false`), die Stufe kommt aus Bewertungen.
- **Bedienung:** Modus „Füllen“/„Kreuzen“ als native Radiobuttons (kein Neuzeichnen nötig). Das erste Feld eines Strichs
  entscheidet: Hat es schon die Markierung des Modus, wird geleert, sonst markiert. Der Strich rastet auf die Zeile oder
  Spalte ein, in der er das erste Feld verlässt; Vorschau per `data-preview`, beim Loslassen ein Zug (ein Undo-Schritt).
  Erfüllte Hinweise werden grau. Nach dem Lösen verschwinden Kreuze und Linien, das Bild erscheint in der Typfarbe.
  Tastatur per roving tabindex; das Label jeder Zelle nennt auch die Hinweise ihrer Zeile und Spalte.
- **Layout und Zoom:** Hinweise oben und links sind eigene SVGs in einem CSS-Grid, die Hinweiszellen sind schmaler als
  Spielfelder. Ohne Zoom passt sich die Zellgröße per Container-Query der Breite an, mit dem Zoom-Knopf (Checkbox, `:has`)
  sind es 44 px. Der Bereich scrollt dann, die Hinweise bleiben stehen (`position: sticky`) und lassen sich per Wischen
  scrollen (`touch-action: pan-x pan-y`), auf dem Raster malt der Finger.
- **Editor:** Malen und Radierer ziehend im Grid-Editor, die Hinweise folgen jeder Änderung (`fromImage`). Bei Mehrdeutigkeit
  markiert der Editor die Felder, in denen zwei Lösungen abweichen. Ein Rätsel ohne Bild (Kopie aus einem Link) bekommt
  sein Bild aus der eindeutigen Lösung zurück (`editorImage`). Die aufklappbare Vorschau zeigt die Hinweise neben dem Bild;
  sie ist nur zum Ansehen, ihre SVGs lassen Wischgesten durch (`touch-action: auto`), damit die Seite darüber scrollt.
- Beispiele sind selbst gezeichnete Pixelbilder; der Test prüft Eindeutigkeit und dass kein Bild in den Daten steckt.

### Quiz (`quiz`)

```ts
type QuizQuestion =
  | { kind: "single"; id: string; text: string; options: string[]; answer: string }  // answer = Hash, "" = nicht gesetzt
  | { kind: "multi";  id: string; text: string; options: string[]; answer: string }
  | { kind: "text";   id: string; text: string; answers: string[] }                  // Hashes normalisierter Antworten
  | { kind: "number"; id: string; text: string; value: number; tolerance: number };
type QuizData = { questions: QuizQuestion[]; passPercent: number };
type QuizState = { index: number; answers: (QuizAnswer | null)[]; finished: boolean };
type QuizMove = { type: "answer"; answer: QuizAnswer } | { type: "next" };
```

- **Antworten nicht im Klartext speichern:** Da das Rätsel im Link steckt, werden Lösungen gehasht
  (SHA-256, davon 128 Bit = 32 Hex-Zeichen, das hält Links kurz). Salt ist eine zufällige **Fragen-ID**
  (statt Titel und Fragenindex), damit Umbenennen und Umsortieren die Hashes nicht ungültig machen.
  Fragen-IDs dürfen deshalb nichts über die Antwort verraten.
  - Auswahlfragen: Hash über die Menge der richtigen **Options-Indizes** (`choiceHash`). Textänderungen an Optionen
    lassen die Markierung gültig; beim Löschen einer Option wird neu kodiert. Der Editor (und das Feedback nach dem Antworten)
    findet die richtigen Optionen durch Ausprobieren (höchstens 2⁸ Mengen, zwischengespeichert).
  - Freitext: Hash über die normalisierte Antwort (`normalizeAnswer`: trimmen, Kleinschreibung, ä→ae, ö→oe, ü→ue, ß→ss,
    andere Akzente entfernen, Mehrfach-Leerzeichen zusammenfassen). Nach dem Neuladen zeigt der Editor diese Antworten
    nur noch als „verdeckt“ (nur im laufenden Editor-Durchgang sind sie im Speicher lesbar).
  - Zahlenfragen bleiben im Klartext (Toleranzprüfung).
  Das ist kein echter Schutz, aber es verhindert das Spicken mit einem Blick in den Link.
- Ablauf: eine Frage pro Bildschirm mit Fortschrittsanzeige; „Antworten“ zeigt sofort richtig/falsch (bei Auswahl- und
  Zahlenfragen mit Lösung), „Weiter“ geht zur nächsten Frage, am Ende eine Auswertung. **Kein Undo** (sonst könnte man nach
  dem Feedback umentscheiden) und kein Zugzähler (`controls`).
- Gelöst = alle Fragen beantwortet und Bestehensgrenze erreicht. „Verifiziert“ heißt also: Der Ersteller hat sein Quiz bestanden.
- Kein Solver nötig.
- Editor formularbasiert (kein Raster): Fragen hinzufügen, verschieben, löschen, Fragetyp wechseln (zwischen Einfach- und
  Mehrfachauswahl bleiben Optionen erhalten). Textfelder übernehmen Änderungen bei `change` (nicht bei jedem Tastendruck),
  damit die Undo-Historie nicht pro Zeichen wächst.
- Bilder erst ab Phase 2 (M14, siehe „Bilder in Quizfragen“).

## Teilen per Link (`core/share.ts`)

```
PuzzleDocument → JSON.stringify → UTF-8 → CompressionStream("deflate-raw") → Base64url
URL: https://<host>/#/p/1.<code>      ("1." = Codec-Version)
```

- Beim Öffnen: dekodieren → `migrate` (falls `typeVersion` alt ist) → `validate` → spielen.
  **Alles aus Links ist untrusted:** strikte Validierung, Größenlimits (z. B. max. 100×100 Raster, max. 200 Fragen),
  keine HTML-Interpretation von Texten (lit-html escapt standardmäßig, kein `unsafeHTML` verwenden).
- Zielgröße: unter etwa 2 000 Zeichen URL, damit Messenger den Link nicht abschneiden. Der Editor zeigt die Linklänge an.
- Teilen-Dialog: Link als markierbares Feld, Linklänge (Warnung über 2 000 Zeichen), „Link kopieren“
  (`navigator.clipboard.writeText()`, Fallback `execCommand("copy")` für unsichere Kontexte wie den Dev-Server im LAN)
  und „Teilen“ per `navigator.share()`, wenn vorhanden (nur in sicheren Kontexten, also https).
- Kaputte Links führen zu einer Fehlerseite mit verständlicher Meldung je Fehlerart (beschädigt, zu groß, neuere Version, unbekannter Typ).
  Bei „neuere Version“ und „unbekannter Typ“ hilft eine neuere App, deshalb bietet die Seite „Neu laden“ an (offline mit dem
  Hinweis, dass dafür Internet nötig ist). Weil der Service Worker zuerst das Netz fragt, holt ein Neuladen die neueste
  Version. Das betrifft vor allem PWAs, die schon vor einem Deployment im Hintergrund offen waren.

## Routen

| Hash | View |
|---|---|
| `#/` | Start (Typen-Auswahl, zuletzt gespielt) |
| `#/library` | eigene Rätsel (IndexedDB) |
| `#/p/<code>` | geteiltes Rätsel spielen |
| `#/a/<profilId>` | Autorenseite: alles Veröffentlichte eines Autors (M87) |
| `#/stats` | Statistik und Abzeichen (M88) |
| `#/new/<type>` | neues Rätsel im Editor |
| `#/edit/<localId>` | eigenes Rätsel bearbeiten |
| `#/play/<localId>` | eigenes Rätsel oder eingebautes Beispiel spielen |
| `#/impressum` | Impressum (Angaben in `src/imprint.ts`) |
| `#/datenschutz` | Datenschutzerklärung (Einstellungen in `src/privacy.ts`, Texte in `src/i18n/de.ts` und `en.ts`) |

## Lokale Speicherung (IndexedDB)

Die Datenbank `raetsel` enthält diese Stores:
- `puzzles` mit `{ id, doc: PuzzleDocument, updatedAt }` für eigene Rätsel (`id` = `crypto.randomUUID()`).
- `progress` mit `{ key, solved, bestMoves }` für gespielte Rätsel.
  `key` = SHA-256 über `[type, typeVersion, data]`, also über den Inhalt statt über den Link-Code:
  Dasselbe Rätsel als Beispiel, per Link oder als Bibliothekskopie teilt sich den Fortschritt; Titeländerungen
  ändern ihn nicht, jede Änderung am Rätsel selbst schon. Einen Spielstand zum Fortsetzen (`lastState`) gibt es noch nicht.
- Ist IndexedDB nicht verfügbar (manche privaten Modi), läuft die App mit einem In-Memory-Speicher weiter.
- Auch Einträge aus IndexedDB gehen beim Öffnen durch `loadDocument` (Daten können aus älteren App-Versionen stammen).

## PWA

- `public/manifest.webmanifest` mit Name, Icons (192, 512, maskable 512, SVG) und `display: standalone`;
  `apple-touch-icon` und Meta-Tags für iOS in `index.html`. Alle Pfade relativ (`vite build --base=./`),
  damit die App auch in einem Unterordner läuft (GitHub Pages: `https://<user>.github.io/<repo>/`) und ebenso direkt
  unter der eigenen Domain (`https://kibix.app/`).
- `public/sw.js`: Die Seite kommt zuerst aus dem Netz, mit dem Cache als Fallback; die gebauten Dateien (`assets/`, Hash im
  Namen) kommen seit v4 zuerst aus dem Cache. Beim Installieren werden App-Shell und die gebauten
  Bundles (aus `index.html` gelesen) gecacht, also funktioniert die App schon nach dem ersten Besuch offline. Seit v2
  folgt er in den Bundles den Verweisen `"./name-hash.js"` und cacht auch die per `import()` geladenen Teile (beide
  Sprachen, Escape-Raum, seit v3 auch den Hinweis-Worker); ohne die Texte könnte die App nach einem Update offline nicht starten.
  Seit v4 (M86) geschieht das nach jedem Laden der Seite, wenn sie zu einer neuen App-Version gehört: `sw.js` selbst
  ändert sich bei einem Update meist nicht, wird also nicht neu installiert, und die nachgeladenen Typen würden offline
  fehlen. Die Dateien der vorigen Version bleiben für noch offene Seiten liegen, ältere werden gelöscht.
  Offline-Navigation (auch geteilte Links) bekommt die App-Shell. Geteilte Rätsel funktionieren offline,
  weil sie komplett im Link stecken. Registriert wird der Service Worker nur im Produktions-Build.

## Barrierefreiheit

- Alles ist per Tastatur bedienbar, mit einem einheitlichen Fokusrahmen (`:focus-visible`, in SVG als Kontur).
- Ausparken: Tab wählt einen Block, Pfeiltasten schieben ihn (Vorschau wie beim Ziehen), Enter/Leertaste oder
  Verlassen des Blocks setzt ihn ab, Esc bricht ab. Ein Absetzen ist ein Zug, so zählt die Tastatur wie das Ziehen.
- Laser: Tab wählt einen drehbaren Spiegel, Enter/Leertaste klappt ihn um; eine Live-Region sagt an, wie viele Ziele getroffen sind.
- Spielfelder sind `role="group"` mit Bedienhinweis im Label; Spielsteine haben `role="button"` und beschreibende Labels.
- Jede Seite setzt `document.title`.
- Kontraste nach WCAG geprüft: Text mindestens 4,5:1, Bedienelemente und Spielsteine mindestens 3:1
  (eigenes Token `--control-border` für Eingabefelder).
- Animationen respektieren `prefers-reduced-motion`.

## Deployment

- `.github/workflows/deploy.yml`: bei jedem Push auf `main` testen, bauen und auf GitHub Pages veröffentlichen.
  Einmalig in GitHub einstellen: Settings → Pages → Source „GitHub Actions“.
- **Eigene Domain** `kibix.app` (seit November 2026): eingetragen in den Pages-Einstellungen des Repositorys, nicht als
  `CNAME`-Datei (beim Deployment per GitHub Actions wird sie ignoriert). DNS-Einträge und Einrichtung stehen im README.
  Im Code ist keine Adresse fest eingetragen: Teilen-Links, QR-Codes, Galerie-Links und die Rücksprung-Adresse der Mails
  entstehen aus `location.origin` und `location.pathname`. Nur Supabase muss die Adresse kennen (Site URL und Redirect
  URLs im Projekt `prod`).
- **Umzug von github.io:** GitHub leitet die alte Adresse per 301 weiter, das Fragment (`#/p/…`) bleibt erhalten.
  IndexedDB und `localStorage` hängen aber am Origin: Bibliothek, Fortschritt, Anmeldung und Einstellungen von der alten
  Adresse fehlen auf der neuen. Mit Konto holt der Sync (M27) Rätsel und Fortschritt zurück, ohne Konto sind sie weg.
- Der Workflow bricht ab, solange `src/imprint.ts` nicht ausgefüllt oder die Datenschutzerklärung nicht freigegeben ist
  (`scripts/check-legal.ts`; mit Backend in `.env.production` muss zusätzlich der Mailanbieter eingetragen sein).
- `.github/workflows/keep-alive.yml` fragt alle drei Tage jedes konfigurierte Supabase-Projekt ab, damit es nicht pausiert.
  GitHub deaktiviert geplante Workflows nach 60 Tagen ohne Aktivität im Repository; dann muss man sie neu aktivieren.

## Phase 2: Backend (Supabase)

**Entscheidung:** Supabase in der EU-Region (Frankfurt), angesprochen **ohne SDK** direkt per `fetch`
(PostgREST unter `/rest/v1`, Auth unter `/auth/v1`, Storage unter `/storage/v1`, Edge Functions unter `/functions/v1`).
Verworfen wurden PocketBase (eigener Server mit Betriebsaufwand), Cloudflare Workers + D1 (Auth und API selbst schreiben)
und Firebase (Zähler nur mit kostenpflichtigen Functions, umständlich ohne SDK, proprietär).

```
GitHub Pages (statische App) ──fetch──▶ Supabase (Frankfurt)
                                          ├─ Auth: E-Mail + Passwort
                                          ├─ Postgres + Row Level Security: profiles, puzzles, chains, likes, ratings, reports
                                          ├─ Edge Function (Deno): publish
                                          └─ Storage: Quizbilder (M14)
```

### Konfiguration und API-Zugriff
- `src/backend.ts` liest `VITE_SUPABASE_URL` und `VITE_SUPABASE_KEY` aus `.env.development` (Dev-Server, Projekt `dev`)
  bzw. `.env.production` (Build, Projekt `prod`). Beide Dateien sind eingecheckt, denn URL und Publishable Key sind öffentlich.
  Lokale Abweichungen gehören in `.env.*.local` (ignoriert).
- `core/api.ts` (`createApi`) kapselt `fetch`: Der Key steht nur im Header `apikey`; `Authorization: Bearer` trägt nur das
  Token eines angemeldeten Nutzers. Fehler werden zu `ApiError` mit einer Art (`offline`, `timeout`, `unauthorized`, `forbidden`,
  `not-found`, `conflict`, `rate-limited`, `invalid`, `server`), `apiErrorText` liefert den deutschen Text dazu.
- Migrationen liegen in `supabase/migrations/` und werden von Hand im SQL-Editor angewendet, erst auf `dev`, dann auf `prod`.
  Supabase gibt neuen Tabellen standardmäßig alle Rechte für `anon` und `authenticated`; jede Migration entzieht sie und
  vergibt nur die nötigen Rechte (bis auf Spaltenebene, z. B. darf ein Autor nur Titel und Beschreibung ändern).

### Accounts (M9)
- `core/auth.ts` (`createAuth`) spricht GoTrue unter `/auth/v1` an: Registrieren (Anzeigename als `data.username`, daraus legt
  der Trigger `handle_new_user` das Profil an; ohne Namen, z. B. bei einer Einladung aus dem Dashboard, heißt es
  `spieler_<12 Zeichen der ID>`, siehe `0003_default_username.sql`), Anmelden per Passwort, Abmelden, Passwort vergessen/ändern.
- Die Sitzung (Access- und Refresh-Token, Ablaufzeit, Nutzer) liegt im `localStorage` unter `raetsel-session`.
  `accessToken()` erneuert das Token 60 s vor Ablauf; parallele Anfragen teilen sich eine Erneuerung. Lehnt der Server den
  Refresh-Token ab, ist man abgemeldet; bei Netzfehlern bleibt die Sitzung erhalten. Andere Tabs übernehmen Änderungen über
  das `storage`-Event.
- **Mail-Links:** Bestätigungs- und Reset-Mails führen per `redirect_to` zurück auf die App-Adresse, die Tokens stehen im
  Fragment (`#access_token=…&type=signup|recovery` bzw. `#error=…&error_code=otp_expired`). `app/account.ts` wertet das Fragment
  **vor** dem Start des Hash-Routers aus und ersetzt es durch `#/account` (bei `recovery` mit dem Formular „Neues Passwort“).
- `core/account.ts`: Profil laden, Anzeigename prüfen (`username_available`, gleiche Regel wie der Check-Constraint) und ändern,
  Konto löschen, deutsche Fehlertexte für Auth-Fehlercodes.
- **Konto löschen** läuft über die Datenbankfunktion `delete_account()` (security definer, Migration `0002_accounts.sql`),
  nicht über eine Edge Function: Sie löscht `auth.users` für `auth.uid()`, Profil, Rätsel, Likes, Bewertungen und Meldungen
  folgen per `on delete cascade`. So braucht es keinen Service-Role-Key.
- Mails verschickt in `prod` Brevo per SMTP (`smtp-relay.brevo.com:587`, Absender-Domain `stits.dev`); in `dev` ist die
  Bestätigung aus. Microsoft 365 wurde verworfen: Die SMTP-Anmeldung per Passwort ist dort meist gesperrt und wird abgeschafft.

### Veröffentlichen (M10)
```
Editor ──POST /functions/v1/publish {doc, title, description} + Nutzer-Token──▶ Edge Function „publish“
  1. Token prüfen: GET /auth/v1/user
  2. preparePublication (src/core/publish.ts): loadDocument, „vom Ersteller gelöst“, Solver (Limit 40 000 Knoten),
     Titel/Beschreibung/Größe; minMoves und content_key (= progressKey) berechnet der Server selbst
  3. rpc publish_puzzle mit dem Secret Key: Sperre, Tageslimit (10), Insert; doppelter content_key → 409
```
- Fehler kommen als `{ error: "<code>" }` zurück (`not-verified`, `unsolvable`, `daily-limit`, `duplicate`, …);
  `publishErrorText` macht deutsche Texte daraus. Bei `duplicate` sucht die App das vorhandene Rätsel über den
  Inhaltsschlüssel und verlinkt es.
- `publish_puzzle` (Migration `0004_publish.sql`) ist nur für `service_role` ausführbar; die Tabelle selbst hat für Nutzer
  kein Insert-Recht. Der Secret Key steht der Function als Umgebungsvariable zur Verfügung und verlässt sie nie.
- Der Solver läuft serverseitig mit niedrigerem Limit als im Editor (2 s CPU pro Aufruf). Bricht er ab, wird
  trotzdem veröffentlicht, nur ohne `minMoves`.
- **Deployment:** `.github/workflows/deploy-functions.yml` deployt bei Änderungen an `src/core`, `src/puzzles`, `src/server`
  oder `supabase/functions` mit der Supabase-CLI (`--use-api`, damit Importe außerhalb von `supabase/` funktionieren) in
  alle konfigurierten Projekte. Nötig ist das GitHub-Secret `SUPABASE_ACCESS_TOKEN`.
- `#/g/<id>` lädt das Rätsel per PostgREST (mit Autor), prüft es mit `loadDocument` und spielt es wie einen geteilten Link.
  Der Spielzähler (`register_play`) wird einmal pro Gerät und Rätsel aufgerufen (`localStorage` `raetsel-plays`).
- Auf der Kontoseite listet „Meine Veröffentlichungen“ die eigenen Rätsel; Titel und Beschreibung lassen sich ändern,
  zurückziehen heißt löschen.

### Galerie (M11)
- **Schwierigkeit:** eine gemeinsame Skala 1–3 (leicht, mittel, schwer) in `puzzles.difficulty`. Typen mit Solver bekommen
  sie beim Veröffentlichen aus `minMoves` und den `levels` ihrer `rules.ts` (Rush Hour ≤ 8 / ≤ 20, Laser ≤ 3 / ≤ 7),
  das Quiz später aus den Bewertungen (M12, 1–2 leicht, 3 mittel, 4–5 schwer). Für „Schwierigste zuerst“ gibt es die
  generierte Spalte `hardness` = Stufe · 100 000 + Züge (Migration `0005_gallery.sql`).
- **Route** `#/gallery?type=laser&level=2&sort=likes`: Filter stehen in der Route (Standardwerte weggelassen), damit
  Zurück und Links sie behalten. Filterwechsel ersetzen den Verlaufseintrag. Zurück von einem Rätsel behält die geladene Liste.
- **Keyset-Pagination** (`core/gallery.ts`): sortiert nach `<spalte> desc, id desc`, die nächste Seite filtert per
  `or=(<spalte>.lt.<wert>,and(<spalte>.eq.<wert>,id.lt.<id>))`. Eine Zeile mehr als die Seitengröße verrät, ob es weitergeht.
  Pro Sortierung gibt es einen Index (nur sichtbare Rätsel).
- **Gelöst-Markierung:** Die Karten laden `content_key` mit; er ist gleich dem `progressKey`, also reicht ein Blick in den
  lokalen Fortschritt.
- Startseite: „Neu in der Galerie“ (die drei neuesten) und je Typ ein Link auf die gefilterte Galerie.

### Likes und Bewertungen (M12)
- `core/reactions.ts`: eigenes Like und eigene Bewertung laden, setzen und ändern. Likes per Insert/Delete, Bewertungen
  per Insert bzw. Patch nur von `value` (kein PostgREST-Upsert, weil Nutzer die Schlüsselspalten nicht ändern dürfen).
- Die Spielseite ändert Zähler sofort (optimistisch) und nimmt die Änderung zurück, wenn der Server ablehnt.
- Wer darf: angemeldet, nicht der Autor, Rätsel nicht ausgeblendet, Konto nicht gesperrt. Das prüft RLS (Migration 0001),
  die App blendet die Knöpfe nur passend aus. Bewerten erst nach dem Lösen (lokaler Fortschritt).
- Durchschnitt ab 3 Bewertungen (`MIN_RATINGS`). Für Rätsel ohne `min_moves` setzt `count_rating` (Migration 0006)
  daraus `difficulty`: Ø < 2,5 leicht, < 3,5 mittel, sonst schwer.

### Melden und Moderation (M13)
- Melden: Insert in `reports` (Grund, Kommentar ≤ 500 Zeichen), eine Meldung pro Nutzer und Rätsel (eindeutiger Schlüssel,
  auch nach dem Schließen). Ob man schon gemeldet hat, lädt `fetchMyReaction` mit.
- `report_count` = offene Meldungen. Der Trigger `count_report` blendet ab 3 aus. `mod_release_puzzle` (sichtbar,
  Meldungen schließen) und `mod_hide_puzzle` (ausgeblendet, Meldungen schließen) setzen den Zähler auf 0.
- Moderatoren (`is_moderator`, nur per SQL) sehen über RLS alle Meldungen und ausgeblendete Rätsel und dürfen löschen.
  Sperren und Namen zurücksetzen laufen über `mod_set_banned` und `mod_reset_username`; jede `mod_…`-Funktion prüft
  `is_moderator()` selbst. Moderatoren lassen sich nicht sperren.
- `#/moderation` lädt ausgeblendete Rätsel und solche mit offenen Meldungen (höchstens 100), mit eingebetteten offenen
  Meldungen und Autor. Kommentare sind nicht vertrauenswürdig und werden nur als Text gerendert.
- Live-Tests mit einem Test-Moderator auf `dev`: Zugangsdaten nur lokal in `.env.development.local`.

### Bilder in Quizfragen (M14)
- **Format:** Quiz `typeVersion` 2 mit optionalem `image: { key, alt }` pro Frage; `migrate` übernimmt Version 1 unverändert.
  `key` ist der SHA-256 der Bilddatei (`core/images.ts`, synchron über `sha256Bytes`), der Alternativtext ist Pflicht.
  Höchstens 10 verschiedene Bilder pro Quiz. Der Typ meldet seine Bilder über `rules.imageKeys(data)`.
- **Im Browser** (`ui/image-encode.ts`): auf höchstens 1024 px verkleinern, als WebP (sonst JPEG) mit sinkender Qualität,
  bis ≤ 200 KB. Gespeichert in IndexedDB (Store `images`, DB-Version 2). Nicht mehr benutzte Bilder löscht die Bibliothek beim Laden.
- **Bildquelle:** Spiel und Editor bekommen eine `ImageSource`: eigene Rätsel aus IndexedDB (Object-URLs), veröffentlichte
  aus Supabase Storage (`quiz-images/<rätsel-id>/<key>`, öffentlicher Bucket, Migration `0008_images.sql`). Fehlt ein Bild
  (Teilen-Link), zeigt das Quiz den Alternativtext; der Teilen-Dialog weist darauf hin.
- **Veröffentlichen:** Die App schickt die Bilder als Base64 mit. `prepareImages` prüft für jeden Schlüssel im Dokument
  Größe, Typ (WebP/JPEG anhand der Datei-Signatur) und Hash. Die Function lädt sie nach dem Insert hoch; scheitert ein Upload,
  löscht sie das Rätsel wieder. „In Bibliothek kopieren“ lädt die Bilder eines veröffentlichten Quiz nach IndexedDB.
- **Löschen:** Storage-Dateien lassen sich nicht per SQL löschen. Die Edge Function `cleanup-images` entfernt einmal täglich
  die Ordner von Rätseln, die es nicht mehr gibt (`.github/workflows/cleanup-images.yml`, geschützt mit `CLEANUP_SECRET`).
- **Moderation:** Die Moderationsansicht zeigt Vorschaubilder der Bilder eines Rätsels.

### Rätsel-Ketten (M24)
- **Datenmodell** (Migration `0009_chains.sql`): Tabelle `chains` mit Titel, Beschreibung, Abschlusstext (`outro`) und
  `steps` als jsonb-Liste `[{ puzzle, key, text }]` (2–20 Einträge). `key` ist der `content_key` des Rätsels zum Zeitpunkt
  des Veröffentlichens; er ändert sich nie, also zeigen Galerie-Karten den eigenen Fortschritt ohne weitere Abfrage.
  Es gibt keinen Fremdschlüssel auf `puzzles`: Ein zurückgezogenes Rätsel bleibt in der Liste stehen und gilt als
  „nicht mehr verfügbar“.
- **Veröffentlichen** über die Datenbankfunktion `publish_chain(title, description, steps, outro)` (security definer,
  aufrufbar für `authenticated`, keine Edge Function nötig): Sperre, Tageslimit 5, Längen, Format der Schritte, keine
  doppelten Rätsel, jedes Rätsel muss existieren und sichtbar sein. Sie baut die Schritte selbst neu auf (nur `puzzle`,
  `key`, `text`). Fehler kommen mit `PT400`/`PT403`/`PT429` (HTTP-Status), die Meldung ist ein Code
  (`invalid-steps`, `unavailable-puzzle`, …), den `chainErrorText` übersetzt. Tabelle und Funktion haben dieselben
  Grenzen wie `CHAIN` in `core/chains.ts`.
- Autoren dürfen nur Titel und Beschreibung ändern und löschen (zurückziehen); Moderatoren dürfen löschen. Spielzähler
  über `register_chain_play` wie bei Rätseln.
- **Melden:** `reports` hat jetzt `puzzle_id` *oder* `chain_id` (Check-Constraint), eine Meldung pro Nutzer und Kette.
  `count_report` blendet Ketten wie Rätsel ab 3 offenen Meldungen aus; `mod_release_chain` und `mod_hide_chain`
  entsprechen den Funktionen für Rätsel. Die Moderationsansicht lädt Rätsel und Ketten und sortiert sie gemeinsam.
- **Fortschritt** bleibt lokal: `chainProgress` (rein, getestet) markiert jeden Schritt als gelöst, offen, gesperrt oder
  nicht verfügbar. Ein Schritt ist frei, wenn alle davor gelöst oder nicht verfügbar sind. Verfügbar heißt: Das Rätsel
  kommt bei `id=in.(…)&hidden=is.false` zurück (ausgeblendete gelten auch für Autor und Moderation als nicht verfügbar).
- **App:** `#/c/<id>` zeigt die Übersicht, `#/c/<id>/<n>` spielt Schritt n wie ein veröffentlichtes Rätsel (Likes,
  Bewertung, Melden des Rätsels wie gewohnt), mit dem Text vor dem Rätsel über dem Spielfeld und „Weiter“ im
  Gelöst-Dialog. Die Übersicht lädt immer neu, Schritte nutzen die geladene Kette. `#/chain/new` ist der Editor;
  der Entwurf liegt nur im App-Zustand.

### Zeitmessung und Ranglisten (M25)
- **Zeit** (`core/timer.ts`, rein): Sie startet mit dem ersten Zug, pausiert bei verdeckter Seite (`visibilitychange`) und
  stoppt beim Lösen. Rückgängig nach dem Lösen setzt denselben Versuch fort, „Neustart“ beginnt einen neuen. Gemessen wird
  mit `performance.now()`; solange sie läuft, rendert die App einmal pro Sekunde. Die Bestzeit steht als `bestTimeMs` im
  Fortschritt, unabhängig vom Bestwert der Züge. Das Feld ist optional, deshalb braucht IndexedDB keine neue Version.
- **Zugfolge:** Die Spiel-Session merkt sich zu jedem Zustand den Zug davor; `path(session)` liefert die Züge vom Start
  bis zum aktuellen Stand ohne zurückgenommene. Züge sind schlichtes JSON.
- **Rangliste je Typ:** `PuzzleRules.ranking` ist `"moves"` (wenigste Züge, bei Gleichstand die Zeit) oder `"time"`
  (Nonogramm). Ohne `ranking` (Quiz) gibt es keine Rangliste.
- **Eintragen** über die Edge Function `submit-score`: Token prüfen, Rätsel mit dem Service-Key laden (unsichtbare und
  eigene werden abgelehnt), `loadDocument`, dann `checkSolution` (höchstens 5 000 Züge, jeder muss von `applyMove`
  angenommen werden, keiner nach dem lösenden, am Ende gelöst; Züge zählt der Server). Die Zeit wird nur auf
  Plausibilität geprüft (1 ms bis 24 h), sie lässt sich also fälschen – die Züge nicht. 5 000 Züge nachzuspielen kostet
  bei allen Typen unter 40 ms.
- **Datenmodell** (`0010_scores.sql`): `scores` mit einer Zeile je Spieler und Rätsel (bestes Ergebnis). Nur
  `submit_score` (Service-Role) schreibt; die Tabelle selbst ist nicht lesbar. `leaderboard(puzzle)` (anonym aufrufbar)
  liefert die Top 10 und den eigenen Platz, gleiche Ergebnisse teilen sich einen Platz. Gesperrte Spieler und der Autor
  fehlen in der Liste, auch mit älteren Einträgen. `mod_clear_scores(user)` entfernt einen Spieler aus allen Ranglisten
  (in der Rangliste und in der Moderationsansicht).
- **Offline:** Scheitert das Senden ohne Verbindung (oder mit Serverfehler), wartet das Ergebnis im `localStorage`
  (`raetsel-score-queue`, höchstens 10) und wird beim Start, bei `online` und nach der Anmeldung gesendet – nur für das
  Konto, mit dem gelöst wurde.

### Rätsel des Tages (M26)
- **Welcher Tag:** Der Tag wechselt um Mitternacht deutscher Zeit (`daily_today()`, Europe/Berlin), für alle gleich. Die
  App rechnet nie mit der Uhr des Geräts, sondern übernimmt den Tag aus der Antwort des Servers.
- **Auswahl ohne Cron-Job** (`0011_daily.sql`): `daily_puzzle()` (anonym aufrufbar, per POST, weil sie schreibt) liefert
  das Rätsel des heutigen Tags und wählt beim ersten Aufruf des Tages eins (`pick_daily`): sichtbar, Autor nicht gesperrt,
  ein Typ mit Rangliste (die Typen ohne stehen als Liste im SQL, ein Test vergleicht sie mit `rules.ts`). Zuerst Rätsel,
  die noch nie dran waren, dann solche eines anderen Typs als gestern, dann die meistgelikten und meistgespielten. Sind
  alle schon dran gewesen, kommt das zurück, dessen Tag am längsten her ist. Gleichzeitige erste Aufrufe sind über den
  Primärschlüssel `day` abgesichert (`on conflict do nothing`). Ist das heutige Rätsel ausgeblendet oder zurückgezogen
  (`puzzle_id` wird dann `null`), wählt der nächste Aufruf neu; ersetzt wird nur, wenn niemand dazwischen ersetzt hat.
  In einer leeren Galerie liefert die Funktion eine Zeile ohne Rätsel.
- **Tagesrangliste:** Lösungen unter `#/daily` schickt die App mit `daily: <Tag>` an `submit-score`. Die Function spielt
  sie wie in M25 nach und ruft zusätzlich `submit_daily` auf: Nur die erste Lösung des Tages zählt (`repeat` danach). Der
  Vortag zählt noch, damit wer kurz vor Mitternacht anfängt, nicht leer ausgeht; älter oder ein inzwischen ersetztes
  Rätsel gibt `expired`. Das Ergebnis geht außerdem in die normale Rangliste. Autoren bekommen bei ihrem eigenen Rätsel
  des Tages keinen Ranglisten-Eintrag, die Serie zählt aber. `daily_leaderboard(day)` wie `leaderboard()`, nur für die
  Ergebnisse zum aktuellen Rätsel des Tages.
- **Serie:** Tage am Stück mit Eintrag in `daily_scores`, bis heute oder – solange heute noch offen ist – bis gestern
  (`daily_streak`, mitgeliefert von `daily_puzzle()`). Ohne Konto zählen die auf dem Gerät gelösten Tage
  (`localStorage` `raetsel-daily-days`, höchstens 400). Angemeldet zählt der Server; eine heutige Lösung, die noch in der
  Warteschlange steckt, rechnet `dailyStatus` dazu.
- **Ansichten:** Karte „Rätsel des Tages“ auf der Startseite (Typ, Stufe, gelöst, Serie). `#/daily` spielt das heutige
  Rätsel an Ort und Stelle (die Route bleibt, ein Neuladen holt das Rätsel des Tages neu) mit der Tagesrangliste daneben
  und der Serie im Gelöst-Dialog.
- **Moderation:** Oben in der Moderationsansicht heute und die nächsten 14 Tage (`mod_daily_plan`). Ein Galerie-Link
  plant ein Rätsel für einen Tag (`mod_plan_daily`); heute zu planen ersetzt das heutige Rätsel. Ergebnisse zum alten
  bleiben für die Serie erhalten, verschwinden aber aus der Tagesrangliste. Geplante künftige Tage lassen sich entfernen
  (`mod_unplan_daily`). Künftige Pläne sind nicht öffentlich: Beide Tabellen sind nur über die Funktionen erreichbar.
  `mod_clear_scores` leert jetzt auch die Tagesranglisten eines Spielers.

### Synchronisierung von Bibliothek und Fortschritt (M27)
- **Was:** eigene Rätsel und Entwürfe (mit Löschungen), deren Bilder und der Fortschritt (gelöst, beste Züge, beste
  Zeit je `progressKey`). Nicht: Teilen-Warteschlange, Serie ohne Konto, Einstellungen.
- **Zusammenführen** (`core/sync.ts`, rein und getestet) Eintrag für Eintrag: Bei Rätseln gewinnt die neuere Änderung
  (`updatedAt`, gesetzt vom Gerät, das geändert hat; bei Gleichstand bleibt die lokale). Löschen hinterlässt lokal einen
  Grabstein mit Zeitpunkt, der wie eine Änderung zählt: Eine spätere Bearbeitung auf einem anderen Gerät holt das Rätsel
  zurück. Beim Fortschritt zählt „irgendwo gelöst“ und, unabhängig voneinander, die wenigsten Züge und die beste Zeit.
- **Ablauf eines Syncs** (`syncOnce`): erst alles holen, was sich seit dem Cursor geändert hat (`sync_pull`, Seiten zu
  100), dann die eigenen Änderungen senden (`sync_push`, je 50 Rätsel und 500 Fortschritte, Löschungen zuerst). Vorher
  lädt er die Bilder der Rätsel hoch, die noch nicht im Konto sind; scheitert ein Upload, wartet das Rätsel auf den
  nächsten Sync.
- **Cursor:** Statt `changed_at` vergibt der Server eine Änderungsnummer pro Konto (`sync_state.rev`, `rev` in jeder
  Zeile). Zeitstempel kommen bei gleichzeitigen Transaktionen nicht in Commit-Reihenfolge an, eine Nummer unter
  Zeilensperre schon; falsch gehende Geräte-Uhren spielen für den Cursor keine Rolle. `sync_push(known, …)` liefert die
  neue Nummer als Cursor zurück, wenn das Gerät vorher alles kannte (`known`), sonst `known` – dann holt der nächste Sync
  auch die eigenen Änderungen noch einmal (ohne Wirkung).
- **Server** (`0012_sync.sql`): `sync_push` (security definer) setzt nur neuere Stände durch, kappt `updated_at` auf die
  Server-Zeit (eine vorgehende Uhr gewinnt sonst für immer), überspringt unveränderte Dokumente und unbekannte Löschungen
  und prüft die Grenzen. Rätsel über einer Grenze kommen als `rejected` zurück und bleiben auf dem Gerät markiert. Lesen
  nur die eigenen Zeilen (RLS), schreiben nur über die Funktion. Konto löschen entfernt alles per `on delete cascade`.
- **IndexedDB-Version 3:** Stores `tombstones`, `dirty` („geändert seit dem letzten Sync“, Schlüssel `p:<id>` bzw.
  `g:<key>` mit einem Stempel) und `meta` (Cursor, letzter Sync und hochgeladene Bilder je Konto unter `sync:<uid>`,
  dazu `owner`). Lokale Änderungen setzen die Markierung in derselben Transaktion; `clearDirty` entfernt nur
  Markierungen, deren Stempel sich seit dem Senden nicht geändert hat. Was vom Server kommt, geht durch `applyRemote`
  (eine Transaktion, ohne Markierung) und vorher durch `loadDocument(…, { draft: true })`; Dokumente einer neueren
  App-Version werden gespeichert und nach dem Update angezeigt.
- **Wann:** beim Start, nach der Anmeldung, beim Sichtbarwerden der Seite, bei `online`, 3 s nach dem Speichern und mit
  „Jetzt synchronisieren“ im Profil (dort auch „zuletzt synchronisiert“, Fehler und abgelehnte Rätsel). Es läuft immer
  nur ein Sync; Anfragen währenddessen führen zu genau einem weiteren.
- **Welche Daten zu welchem Konto gehören** (`ownerDecision`): Das Gerät merkt sich das Konto des letzten Syncs. Beim
  Abmelden bleibt alles auf dem Gerät. Dasselbe Konto synchronisiert einfach weiter; ein Gerät ohne Sync (oder nach dem
  Löschen des Kontos) übernimmt seine Daten ohne Rückfrage ins Konto. Meldet sich ein anderes Konto an und liegen Daten
  auf dem Gerät, fragt das Profil: „In mein Konto übernehmen“ oder „Vom Gerät entfernen“ (dann wird das Konto geladen).
  Bis zur Antwort wird nicht synchronisiert.
- **Bilder** liegen privat in `user-images/<uid>/<key>` (Storage-Policies: nur der eigene Ordner, lesen, hochladen,
  ersetzen; höchstens 100 Dateien über `user_image_count()`, seit M48 400). Hochgeladen wird mit `x-upsert`, weil gleicher Schlüssel
  gleiche Bytes heißt. Geladen wird ein Bild erst, wenn es angezeigt wird und lokal fehlt. `cleanup-images` löscht
  täglich die Ordner gelöschter Konten und Bilder, die keins der synchronisierten Rätsel mehr benutzt und die älter als
  ein Tag sind. Lässt sich ein Dokument dabei nicht lesen, bleiben alle Bilder dieses Kontos.
- **Free-Tier** (500 MB Datenbank, 1 GB Storage): Ein Rätsel ist meist 0,5–5 KB groß, ein Fortschritt etwa 150 Byte. Mit
  typisch 20 Rätseln und 200 Fortschritten sind das rund 100 KB pro Konto, also Platz für einige Tausend Konten. Die
  Grenzen deckeln den schlimmsten Fall pro Konto: 500 Rätsel × 64 KB = 32 MB Datenbank (2 000 Zeilen mit Grabsteinen,
  5 000 Fortschritte) und 100 Bilder × 200 KB = 20 MB Storage. Ein Dutzend Konten am Limit würde den Free-Tier sprengen;
  dann im Dashboard nachsehen (`sync_puzzles` nach Nutzer summieren) und die Grenzen senken.

### Englisch und Sprache pro Rätsel (M28)

- **Texte:** `i18n/de.ts` legt die Schlüssel fest, `i18n/en.ts` hat den Typ `Record<MessageKey, string>`; `t.test.ts`
  prüft dieselben Schlüssel und Platzhalter. Mehrzahl über `tn(key, count)`: Sagt `Intl.PluralRules` „one“, wird
  `<key>One` genommen, falls es ihn gibt. Die Zahl steht als `{count}` im Text.
- **Aktive Sprache** (`ui/language.ts`): „Automatisch“ (Standard) nimmt die erste Sprache aus `navigator.languages`, die
  die App kann, sonst Englisch. Unter Profil › Darstellung › Sprache fest wählbar, gespeichert im `localStorage`
  (`knobelkiste-lang`). `app/context.ts` setzt sie vor dem ersten Rendern; ein Wechsel rendert neu ohne Neuladen,
  `<html lang>`, `document.title` und die Seitenbeschreibung folgen. Das Manifest bleibt deutsch.
- **Nur die aktive Sprache laden** (seit M45): `i18n/t.ts` importiert `de.ts` nur als Typ und lädt die Texte einer
  Sprache per `import()` (`loadMessages`), jede Sprache ist eine eigene Datei. `app/context.ts` wartet beim Start mit
  Top-Level-`await` auf `startLanguage` (gewählte Sprache, sonst die andere; lädt keine, startet die App trotzdem und zeigt
  die Schlüssel). `applyLanguage` ist asynchron; scheitert ein Wechsel offline, bleibt die Sprache und ein Hinweis
  erscheint (`languageUnavailable`). `setLanguage` verlangt geladene Texte; Tests geben sie mit `provideMessages` vor
  oder laden sie. Spart rund 55 kB beim Start.
- **Formate:** Datum, relative Zeiten und Zahlen nutzen die aktive Locale. Zur Sprache passende Browser-Locales werden
  übernommen (z. B. `en-GB`), sonst `de-DE` bzw. `en-US`. Formatter werden mit `perLocale()` gecacht und nach einem
  Wechsel neu gebaut. Ausnahme: Die Normalisierung von Quiz-Antworten (`core/hash.ts`) bleibt fest `de-DE`, sonst
  ändern sich die Hashes.
- **Beispiele:** Rätsel ohne Text haben einen Titel je Sprache (`title: { de, en }`), das Dokument trägt den deutschen.
  Das Quiz gibt es zweimal, je in einer Sprache (`lang`); Startseite und Levelliste zeigen nur Beispiele, die man lesen
  kann (`examplesIn(lang)`), per Link bleibt jedes spielbar. Der Fortschritt hängt nicht am Titel.
- **Sprache pro Rätsel:** `meta.lang` ist optional, alte App-Versionen verwerfen das Feld, also bleibt `format: 1`.
  Der Inhaltsschlüssel (`progressKey`) ignoriert `meta`, ändert sich also nicht. Neue Rätsel bekommen die
  Oberflächensprache, alte ohne Sprache ebenso beim nächsten Speichern; im Editor ist sie unter „Sprache und Aussehen“ (seit M34 „Beschreibung, Sprache und Aussehen“) änderbar.
  Ein Remix übernimmt die Sprache.
- **Galerie** (Migration `0013_lang.sql`): Spalte `puzzles.lang` (`de`, `en` oder null), `publish_puzzle` übernimmt
  `meta.lang` (neuer Parameter mit Default, die alte Edge Function läuft weiter). Filter `lang` in der Route
  (`#/gallery?lang=en`, Standard: alle, auch ohne Sprache); die Karte zeigt ein Kürzel-Badge („DE“), vorgelesen als
  „Sprache: Deutsch“. Dasselbe Rätsel in zwei Sprachen ist ein Duplikat, weil der Inhaltsschlüssel gleich ist.
- **Entscheidung Mails:** je nach `user_metadata.lang`. Die App schickt die Sprache beim Registrieren mit und
  aktualisiert sie (`PUT /auth/v1/user`), wenn sie sich bei einer Sitzung vom Token unterscheidet oder gewechselt
  wird. Die Vorlagen in `supabase/templates/` wählen mit `{{ if eq .Data.lang "en" }}` den Text; Konten ohne Sprache
  bekommen Deutsch.
- **Entscheidung Impressum und Datenschutz:** übersetzt. Weil `en.ts` alle Schlüssel haben muss, gibt es die Texte
  ohnehin; über der englischen Datenschutzerklärung steht, dass nur die deutsche Fassung verbindlich ist
  (`legalTranslation`, im Deutschen leer).

### Rätsel-Themes (M29)

Der Autor wählt pro Rätsel ein Theme (Farben des Spielfelds); ein geteiltes Rätsel sieht bei allen gleich aus.
Nicht zu verwechseln mit dem App-Farbschema hell/dunkel (`ui/theme.ts`). Themes sind reine Darstellung: Logik,
Solver und Daten bleiben unberührt.

- **Rollen** (`core/puzzle-theme.ts`): Jeder Typ ordnet seine Teile gemeinsamen Rollen zu und nutzt nur die, die er
  hat. So passt jedes Theme auf jeden Typ.

  | Rolle | Bedeutung | Ausparken | Klotski | Sokoban | Eis | Laser | Lights Out | Rohre | Nonogramm | Farbwege | Farbgläser | Sudoku |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | `board` | Brett, Untergrund | Brett | Brett | Boden | Eis | Brett | Brett (neu) | Kachel | Papier | Brett | Hintergrund | Gitter |
  | `line` | Raster, dezente Linien | Linien | Linien | Fugen | Linien | Linien | Loch-Umriss | Spalt | Linien | Linien | – | Linien |
  | `wall` | Hindernis | – | – | Wand | Fels | Wand, fester Spiegel | – | feste Kachel, Nieten | – | Wand | Gläser | – |
  | `figure` | Spielfigur | – | – | Figur | Figur | Laser | – | Quelle | – | – | – | eigene Ziffern |
  | `piece` | bewegliches Teil | Autos waagrecht | 1×1 (2×1 gemischt) | Kiste | – | Spiegel | Licht aus | Rohr | Füllung, Zahlen | – | – | Vorgaben |
  | `accent` | zweites Teil, Sonderfeld | Autos senkrecht | 2×2 (2×1 gemischt) | – | Sand | – | – | – | – | – | – | – |
  | `target` | Ziel | Zielauto, Ausgang | Zielblock, Ausgang | Zielfeld | Ziel | Ziel | – | – | – | – | – | – |
  | `done` | erledigt | – | – | Kiste auf Ziel | erreichtes Ziel | getroffenes Ziel | Licht an | Wasser | Lösungsbild | – | – | – |

  Die Rollen der Typen ab M63 stehen in ihrem eigenen Abschnitt.

  Abgeleitete Farben (Kanten, Glanzlichter, Gesicht der Figur, Mittellinien) rechnet die Palette aus den Rollen
  (`mix`, `detailOn`). Das **Quiz** hat kein Spielfeld und ist nicht themebar; `loadDocument` verwirft dort `meta.theme`.
- **Paletten** (`ui/palette.ts`): Jeder Renderer listet seine CSS-Variablen einmal mit Standardfarbe hell/dunkel
  (unverändert gegenüber vorher) und der Quelle im Theme. `paletteCss` erzeugt daraus das `<style>` (hell, dunkel per
  `data-theme`, dunkel per Systemeinstellung), statt es dreimal auszuschreiben. Mit Theme bekommt das Wurzelelement
  des Bretts die Werte als Inline-Stil (`paletteStyle`); der schlägt die Standardwerte, also sieht ein Brett mit Theme
  im hellen und dunklen Modus gleich aus, nur die App drumherum wechselt. Weil es ein Inline-Stil ist, können
  mehrere Bretter mit verschiedenen Themes auf einer Seite stehen. Ein Test prüft, dass jede Palette genau die
  `themeRoles` des Typs nutzt.
- **Format:** `meta.theme = { colors: { <rolle>: "#rrggbb", … } }` mit allen Rollen, nicht nur eine ID, damit eigene
  Themes (M30) ohne Formatwechsel dazukommen. `parseTheme` verlangt jede bekannte Rolle als Hex-Farbe, verwirft
  unbekannte Rollen und Felder, höchstens 32 Farbschlüssel und 1 KB. Ungültiges fällt still auf den Standard zurück;
  `format` und `typeVersion` bleiben. Der Inhaltsschlüssel ignoriert `meta`: dasselbe Rätsel in anderem Theme ist ein
  Duplikat, der Fortschritt bleibt. Ein Remix behält das Theme.
- **Kontrast** (`contrastProblems`): Nur Paare von Rollen, die der Typ hat. Teile auf dem Brett (`piece`, `wall`,
  `figure`, `target`, `done`, `accent` gegen `board`) brauchen 3:1, `figure` auf `accent` (Figur auf Sand) 2:1,
  `done` neben `piece` 1,5:1, Linien 1,2:1. Laser-, Weg- und Wasserfarben gehören zu den Regeln
  (`LASER_COLORS`, `FLOW_COLORS`, `WATER_COLORS`, `themeFixed`): Ein Theme wählt nur über die Helligkeit des Bretts die helle oder dunkle Variante, die mindestens 2:1
  zum Brett haben muss. `preparePublication` lehnt zu wenig Kontrast mit `theme-contrast` ab; ein Test prüft alle
  vorgefertigten Themes auf allen Typen.
- **Farbe ist nie der einzige Unterschied:** Dafür kamen Formmerkmale dazu: ein Pfeil zum Ausgang auf dem Zielblock
  (Ausparken, Klotski), ein Häkchen statt der Latten auf Kisten im Ziel (Sokoban), breitere Rohre, wenn Wasser fließt
  (Rohre). Lights Out (Glühbirne), Laser (gefülltes Ziel) und Eis (Figur auf dem Ziel) hatten schon eins.
- **Vorgefertigte Themes** (`core/theme-presets.ts`): Garten, Meer, Pastell, Nacht, Weltraum. Gespeichert werden die
  Farben; der Editor erkennt ein Preset an ihnen, sonst zeigt er „Eigenes“.
- **Ansichten:** Auswahl „Theme“ mit Farbvorschau im Editor-Abschnitt „Sprache und Aussehen“ (seit M34 „Beschreibung, Sprache und Aussehen“; ganz unten, auf dem
  Desktop als Karte unter „Einstellungen“); das Bau-Brett und Probespielen zeigen das
  Theme. Spiel, Ketten und Rätsel des Tages übernehmen es über `loadDocument`. Galerie-Karten laden
  `theme:doc->meta->theme` mit (keine Migration) und färben das Platzhalter-Raster, ebenso „Meine Rätsel“.

### Eigene Themes im Editor (M30)

- **Farben anpassen:** Unter der Theme-Auswahl klappt „Farben anpassen“ ein natives `<input type="color">` je Rolle
  auf, die der Typ nutzt. Jede Änderung (`input`) setzt das Theme sofort, das Bau-Brett ist die Live-Vorschau. Die
  Namen kommen aus `themeParts` des Typs (z. B. Sokoban: Boden, Wände, Kisten, Kisten im Ziel); ein Test verlangt
  für jede Rolle in `themeRoles` (und `fixed`) einen Namen. Englische Namen sind klein geschrieben, damit sie in
  Sätzen passen; Beschriftungen und Satzanfänge werden großgeschrieben. Eine Farbe zu ändern hebt „verifiziert“
  nicht auf, weil das Theme nicht zu den Daten gehört.
- **Kontrastwarnungen live** aus `contrastProblems`, als Sätze („Kisten und Boden sind kaum zu unterscheiden.“), eine
  je Paar (die drei Laserfarben teilen sich eine). Darunter: Veröffentlichen geht so nicht, Teilen per Link schon.
  Im Teilen-Sheet steht dann ein offener Prüfpunkt „Theme gut erkennbar“, der Knopf „Veröffentlichen“ ist gesperrt
  (wie die Edge Function, die `theme-contrast` meldet), beim Link steht nur ein Hinweis.
- **Vorlagen** (`core/saved-themes.ts`, rein und getestet): Liste `{ id, name, theme }` im vorhandenen IndexedDB-Store
  `meta` unter `themes`, also ohne neue Datenbankversion. Höchstens 50 Vorlagen, Namen 1–40 Zeichen; kaputte Einträge
  (z. B. aus einer neueren App) werden beim Laden übersprungen. Die Auswahl zeigt „Vorlagen“ und „Meine Themes“ in
  einer Liste; eine Vorlage wird wie ein Preset an ihren Farben erkannt. Ist sie gewählt, lässt sie sich umbenennen
  und löschen; sonst speichert „Als Theme speichern“ die aktuellen Farben als neue Vorlage. Rätsel verweisen nie auf
  eine Vorlage, Löschen ändert also kein Rätsel. `clearLocal` (Kontowechsel „Vom Gerät entfernen“) lässt sie stehen.
- **Entscheidung:** Vorlagen werden nicht synchronisiert (keine Migration). Das Theme eines Rätsels reist ohnehin in
  `meta.theme` mit dem Rätsel; nachrüsten ließe es sich wie M27 mit einer eigenen Tabelle.

### Icon-Katalog (M31)

- **Katalog:** `core/icon-catalog.ts` listet die Icon-IDs (DOM-frei, also kennt auch die Edge Function den Katalog),
  die Dateien liegen als `src/icons/pieces/<id>.svg`. IDs bleiben stabil, der Katalog wächst nur. Erste 15 Icons:
  Katze, Roboter, Pinguin, Gespenst, Geschenk, Apfel, Fass, Stern, Fahne, Blume, Baum, Kaktus, Stein, Sonne, Mond.
  Sie sind selbst gezeichnet (keine fremde Lizenz, keine Namensnennung nötig).
- **Regeln für Icon-Dateien** (`core/icon-catalog.test.ts` prüft jede Datei und dass Katalog und Ordner gleich sind):
  Wurzel `<svg … viewBox="0 0 100 100">`, nur `path`, `circle`, `ellipse`, `rect`, `polygon` und `g`, nur
  Geometrie-Attribute und `class`, jede Form mit `class="main"` oder `class="detail"`, keine Farben, kein Text, keine
  Skripte, Stile oder Verweise, höchstens 4 KB.
- **Laden** (`ui/piece-icons.ts`): `import.meta.glob(…, { query: "?raw", eager: true })` bündelt die Dateien beim Build,
  sie sind also offline da und brauchen kein Paket. Eingefügt werden sie mit `unsafeSVG`, als Gruppe mit `translate` und
  `scale` (ein verschachteltes `<svg>` würde von Seiten-CSS für `svg` verkleinert). Das ist die einzige Stelle mit
  `unsafe…`; sie ist vertretbar, weil nur Dateien aus dem Repository eingefügt werden, die der Test prüft. Rätsel
  enthalten nur IDs, eigene SVGs lassen sich nicht hochladen. Unter `node --test` gibt es kein Vite, dann ist der
  Katalog leer und die Renderer zeichnen wie ohne Icon.
- **Icon-Rollen** nur, wo die Form keine Spielinformation ist: Figur, Kiste und Ziel (Sokoban), Figur, Fels und Ziel
  (Eis), Lampe (Lights Out). Rohre, Spiegel, Nonogramm, Klotski und Ausparken bekommen nur Farben; die Laser-Ziele
  tragen schon Farbsymbole. Die Farben kommen aus den Farbrollen (Figur → `figure`, Kiste → `piece` bzw. `done` im Ziel,
  Ziel → `target`, Fels → `wall`, Lampe aus/an → abgeleitete Töne von `piece`/`done`), über `--icon-main` und
  `--icon-detail`. Eine Kiste mit Icon im Ziel bekommt eine Plakette mit Häkchen, eine Lampe mit Icon leuchtet, wenn sie
  an ist: Farbe bleibt nie der einzige Unterschied.
- **Format:** `meta.theme.icons` (Icon-Rolle → ID). `parseTheme` verwirft unbekannte Rollen und IDs einzeln, eine ältere
  App zeigt also nur diese Teile wie ohne Icon. App-Versionen vor M31 verwerfen das ganze Feld. Kein Formatwechsel.
- **Editor:** „Figuren und Symbole“ unter der Theme-Auswahl, ein Raster aus 44-px-Radiobuttons je Icon-Rolle
  (Standard + Katalog), in den Farben des Themes. Vorlagen und eigene Themes werden an den Farben erkannt (`sameColors`),
  Icons zu wählen lässt die Auswahl also stehen. Die vorgefertigten Themes bringen passende Icons mit.

### Vorschaubilder auf den Karten (M32)

- **Plugin:** `renderPreview(data, theme)` zeichnet die Startstellung (`initState`) als `<svg>` mit `viewBox`, ohne feste
  Größe, ohne Bedienung und Texte, `aria-hidden` (die Karte nennt Titel und Typ). Die Typen nutzen dafür ihre
  `boardLayers` und `ui/preview.ts` (`previewSvg`); beim Laser fehlt die Inventar-Zeile. Das Nonogramm zeigt das leere
  Gitter mit einem Punkt pro Hinweiszahl, die Zahlen wären auf der Karte unlesbar (und die Daten enthalten keine Lösung).
  Jeder Typ mit `themeRoles` hat eine Vorschau, das Quiz keine; `src/puzzles/rules.test.ts` prüft das und zeichnet alle
  Beispiele mit und ohne Theme.
- **Server:** Die berechnete Spalte `preview_data(puzzles)` (`0014_preview.sql`, in PostgREST `select=preview:preview_data`)
  liefert `{ typeVersion, data }`, aber `null` für Typen ohne Spielfeld (ein Quiz kann bis 128 KB Text haben) und für
  Daten über 16 KB. Galerie, Startseite („Neu in der Galerie“) und Ketten-Schritte laden sie mit; die Karte „Rätsel des
  Tages“ holt Theme und Vorschau mit einer eigenen kleinen Abfrage (`fetchCardPreview`), damit `daily_puzzle()` unverändert
  bleibt und `#/daily` nicht wartet. Gemessen: eine Galerie-Seite mit 18 Rätseln wird um etwa 5 KB größer (gepackt < 1 KB).
- **Prüfung** (`core/preview.ts`, rein): `previewData` schickt die Daten durch `loadDocument` (Migration, `validate`), in
  „Meine Rätsel“ mit `draft: true` (`parseDraft`), damit auch Entwürfe mit Problemen eine Vorschau haben. Das Ergebnis wird
  pro Quellobjekt gecacht. Was sich nicht laden oder zeichnen lässt (neuerer Typ, alte App, kaputte Daten), zeigt still das
  Platzhalter-Raster von vorher.
- **Wo:** Galerie-Karten (Liste und Raster), „Meine Rätsel“, Startseite, Ketten-Übersicht (nur offene und gelöste Schritte;
  gesperrte verraten nichts), Karte „Rätsel des Tages“. Ketten-Karten in der Galerie behalten das Ketten-Symbol.
- **Reihenfolge beim Ausrollen:** Die App fragt `preview_data` ab; ohne die Migration schlägt die Galerie-Abfrage fehl.
  Also erst `0014_preview.sql` auf `dev` und `prod` einspielen, dann pushen.

### Tastenkürzel (M33)

- **Zuordnung** (`core/shortcuts.ts`, rein und getestet): `shortcutFor(taste, kontext, mac)` mit den Kontexten Spiel,
  Editor und Probespielen im Editor. Strg bzw. Cmd + Z rückgängig, Strg Y oder Strg Umschalt Z wiederholen (Mac:
  Cmd Umschalt Z), R Neustart (Spiel), H Hinweis (Spiel, M53), Ziffern 1–9 und 0 Werkzeug (Editor), P Bauen/Probespielen, „?“ Übersicht.
  Mit Alt nie: AltGr meldet auf vielen Tastaturen Strg + Alt.
- **Ein Listener** am `document` (`app/keyboard.ts`, `onShortcutKey`), aktiv nur in den Fokus-Ansichten mit Spiel oder Editor.
  Er greift nicht, wenn das Spielfeld die Taste schon verarbeitet hat (`defaultPrevented`: Pfeile, WASD, Enter auf einer
  Zelle), in Textfeldern, Auswahllisten und editierbarem Inhalt (`keysStayInTarget`; Textfelder behalten ihr eigenes
  Rückgängig) und solange ein Dialog, Sheet oder Menü offen ist.
- **Neustart per R** fragt nach (`confirm`), der Knopf nicht: Eine Taste ist schnell versehentlich gedrückt, und ein
  Neustart verwirft den Verlauf.
- **Werkzeuge** sind native Radiobuttons im Grid-Editor; die Ziffer setzt den n-ten auf `checked`. Der Quiz-Editor hat
  keine Werkzeuge, dort tun Ziffern nichts.
- **Anzeige:** Die Übersicht (`ui/components/shortcuts-dialog.ts`) listet nur, was im Kontext wirkt, mit „Strg“ bzw. „⌘“
  aus i18n (`keyCtrl`). Knöpfe tragen `aria-keyshortcuts` und das Kürzel im `title`. Der Knopf „Tastenkürzel“ und die
  Ziffern an den Werkzeugen erscheinen nur bei `(hover: hover) and (pointer: fine)` (Klasse `.kbd-only`), also nicht
  auf Handys und Tablets.

### Zeit ausblenden und Beschreibung im Editor (M34)

- **Laufende Zeit:** Einstellung pro Gerät im `localStorage` (`knobelkiste-timer` = `hidden`, sonst angezeigt;
  `ui/play-settings.ts`), unter Profil › Darstellung. Ausgeblendet fehlt nur die Kachel „Zeit“ im Spiel; der Timer läuft
  weiter (Bestzeit, Ranglisten, Gelöst-Dialog), die Seite rendert dann aber nicht mehr jede Sekunde neu.
- **Beschreibung:** `meta.description` gab es in der Hülle schon (höchstens 2 000 Zeichen, gleich `PUBLISH.maxDescription`).
  Der Editor hält sie im `EditorState` (nicht in der Undo-Historie, wie der Titel), `toDocument` übernimmt sie getrimmt
  und lässt sie leer weg. Teilen per Link nimmt sie mit; der Inhaltsschlüssel ignoriert `meta`, sie ändert also weder
  Fortschritt noch Duplikat-Erkennung. Beim Veröffentlichen ist sie die Vorbelegung des Dialogs und landet wie bisher in der
  Spalte `description`; das veröffentlichte Dokument trägt sie nicht. Ein Remix übernimmt die Beschreibung aus dem
  Dokument bzw. aus der Galerie-Spalte.

### Status in „Meine Rätsel“ (M35)

- **Über Inhaltsschlüssel** (`core/library-status.ts`, rein): Ein Status gilt nur, solange der Inhalt dem
  veröffentlichten bzw. geteilten entspricht, also wird er am `progressKey` des geprüften Dokuments festgemacht.
  Titel, Beschreibung und Theme gehören nicht dazu. Entwürfe mit Problemen haben keinen Schlüssel und sind Entwürfe.
- **„In der Galerie“:** `ownPublishedKeys` lädt beim Öffnen der Bibliothek die `content_key`s der eigenen sichtbaren
  Rätsel (ausgeblendete sind nicht in der Galerie). Nach dem Veröffentlichen kommt der Schlüssel sofort dazu. Das gilt
  auf jedem Gerät des Kontos, ohne einen Status zu synchronisieren; abgemeldet gibt es ihn nicht.
- **„Per Link geteilt“:** Kopieren oder Senden des Links (nicht schon das Öffnen des Teilen-Sheets) legt den Schlüssel
  in die Liste `shared-keys` im IndexedDB-Store `meta` (neueste zuerst, höchstens 500). Nur auf diesem Gerät.
- **Escape-Räume (M46):** dieselben Markierungen. Schlüssel ist `roomContentKey` (Hash aus `roomSaveKey`, wie die
  Spalte `content_key`) des streng geladenen Raums; dafür lädt die Bibliothek den Raum-Chunk, ohne ihn (offline, nicht
  im Cache) zeigen Räume nur „verifiziert“ oder „Entwurf“. `ownPublishedRoomKeys` kommt in dieselbe Menge wie die
  Rätsel-Schlüssel; schlägt eine der beiden Abfragen fehl, zählt die andere trotzdem. Den Link markiert das
  Teilen-Sheet des Editors. Räume stehen weiter in einem eigenen Abschnitt, der Bibliotheksfilter gilt nur für Rätsel.
- **Reihenfolge:** Galerie vor Link vor „verifiziert“ vor „Entwurf“. Der Filter „Entwürfe“ umfasst alles, was weder in
  der Galerie noch geteilt ist. Er steht in der Route (`#/library?filter=…`), Wechsel ersetzen den Verlaufseintrag.

### Weiterspielen (M36)

- **Ein Eintrag** `resume` im IndexedDB-Store `meta`, nur auf diesem Gerät: Route, Inhaltsschlüssel, Zugfolge
  (`session.path`), bisherige Zeit, dazu Typ, Titel, Daten, `typeVersion` und Theme für die Karte auf der Startseite
  (Vorschau wie M32, `thumb` mit dem Eintrag als Quelle). Kein Spielzustand: `replay` (`core/resume.ts`) spielt die Züge
  mit `dispatch` nach, also mit Undo-Verlauf. Wird ein Zug abgelehnt oder ist das Rätsel danach gelöst, beginnt es frisch
  und der Eintrag wird gelöscht.
- **Fortsetzen:** `startPlay` ruft `continueAttempt` auf. Das wartet, bis der Eintrag geladen ist (sonst ginge das
  Neuladen eines Tabs auf der Rätsel-Adresse verloren), und setzt fort, wenn der Inhaltsschlüssel passt, egal über welche
  Route das Rätsel geöffnet wurde. Der Timer ist dann „gestartet, pausiert“ (`continuedTimer`) und läuft mit dem nächsten
  Zug weiter (`nextTimer` ruft dafür `resumeTimer` auf).
- **Speichern** (`resumeAction`): Nach einer Änderung mit Zügen wird eine Sekunde später gespeichert, beim Verlassen der
  Route und beim Verbergen der Seite sofort (mit der Zeit bis dahin). Gelöst oder ohne Züge (Neustart, alles rückgängig)
  wird der Eintrag dieses Rätsels gelöscht; der eines anderen Rätsels bleibt, bis hier ein Zug fällt. Probespielen im
  Editor und Rätsel ohne Inhaltsschlüssel zählen nicht.
- **Ranglisten:** Der fortgesetzte Versuch schickt beim Lösen die ganze Zugfolge und die Zeit beider Teile; beim
  Tagesrätsel gilt die Route `#/daily`, an einem neuen Tag passt der Inhalt nicht mehr und der Eintrag verfällt.

### Suche (M37)

- **Datenbank** (`0015_search.sql`): PostgREST kann kein `or` über eine eigene Spalte und eine eingebettete Tabelle
  (den Autornamen) bilden, und die Galerie braucht `or` schon für die Keyset-Pagination. Deshalb tragen `puzzles` und
  `chains` den Autornamen selbst (`author_name`, gesetzt per Trigger beim Einfügen und nach jeder Umbenennung in
  `profiles`) und eine generierte Spalte `search_text` = lower(Titel + Autor) mit `pg_trgm`-GIN-Index (nur sichtbare
  Zeilen). Ein geänderter Titel aktualisiert sie von selbst.
- **Abfrage** (`core/gallery.ts`): `normalizeSearch` macht aus der Eingabe höchstens 60 Zeichen aus Buchstaben, Ziffern,
  Leerzeichen, Punkt, Apostroph und Bindestrich (alles andere wird Leerzeichen, auch `_`, ein LIKE-Platzhalter), unter
  2 Zeichen keine Suche. `searchCondition` verlangt jedes Wort (höchstens 5): `and=(search_text.ilike."*wort*",…)`.
  Das kombiniert sich mit Typ, Stufe, Sprache, Sortierung und Cursor; Ketten nutzen dieselbe Bedingung.
- **Route:** `q` im Galerie-Filter, für beide Ansichten; der Wechsel Rätsel/Ketten behält die Suche.
- **Oberfläche** (`ui/components/search-field.ts`): ein Formular mit `role="search"`. Der Wert wird als Attribut gesetzt,
  damit ein Rendern während des Tippens nichts überschreibt. In der Galerie sucht es 400 ms nach dem Tippen (Enter
  sofort) und ersetzt dabei den Verlaufseintrag; Startseite (mobil) und Desktop-Navigation öffnen die Galerie mit der Suche.
- **„Meine Rätsel“:** ein lokaler Titelfilter (`matchesTitle`, jedes Wort, ohne Groß- und Kleinschreibung), nicht in der
  Route; er gilt, bis man die Bibliothek verlässt.

### Teilen aus dem Spiel und QR-Code (M38)

- **Welcher Link** (`openPlayShare` in `app/share.ts`): Veröffentlichte Rätsel und das Tagesrätsel teilen `#/g/<id>`,
  Schritte einer Kette die Kette (`#/c/<id>`), geteilte Links sich selbst; Beispiele und eigene Rätsel bekommen wie im
  Editor einen Link mit dem ganzen Rätsel (`#/p/<code>`). Eigene Rätsel nur, wenn sie geprüft sind (`meta.verified`),
  und das Teilen zählt für „Per Link geteilt“ (M35). Versteckte Rätsel und das Probespielen haben keinen Teilen-Knopf.
- **Oberfläche:** „Teilen“ im Mehr-Menü des Spiels, auf dem Desktop zusätzlich als Knopf in der Seitenleiste. Das Sheet
  ist dasselbe wie im Editor (`share-dialog.ts`), ohne den Weg „Veröffentlichen“.
- **QR-Encoder** (`core/qr.ts`, rein): Byte-Modus, Versionen 1–40, alle vier Fehlerkorrekturstufen, Reed-Solomon über
  GF(256), acht Masken mit Strafpunkten nach dem Standard. Die kleinste passende Version bei Stufe L, dann die Stufe so
  hoch, wie es in dieser Version noch passt. `qrPath` liefert die dunklen Module als SVG-Pfad (eine Zeile je Lauf).
  Getestet gegen Referenzmatrizen aus segno für alle 40 Versionen; alle ließen sich mit zxing-cpp zurücklesen.
- **Im Sheet** (`ui/components/qr-code.ts`): eingeklappt, auf Knopfdruck schwarz auf Weiß mit 4 Modulen Ruhezone,
  unabhängig vom Theme, höchstens 20rem breit. Über `QR_MAX_LENGTH` = 1 800 Zeichen (Handy-Test: bis dahin zuverlässig
  lesbar, Version 31) steht statt des Codes ein Hinweis.


### Linien-Symbole, Töne und Vibration (M39)

- **Werkzeug-Symbole** (`ui/tool-icons.ts`): ein gemeinsamer Katalog im Stil von `ui/icons.ts` (24er-viewBox, Strich 2,
  runde Enden). `PaletteItem.icon` ist ein Name aus diesem Katalog; das Raster zeichnet ihn mit `iconSvg`, die
  Beschriftung benennt das Werkzeug. Gleiche Dinge haben in allen Typen dasselbe Symbol (Wand, Radierer, Ziel …).
- **Rückmeldung** (`core/feedback.ts`, rein): `moveFeedback` leitet aus der Sitzung vor und nach `dispatch` „Zug“,
  „ungültig“ (dieselbe Sitzung) oder „gelöst“ ab, nach dem Lösen nichts. Töne und Vibrationsmuster stehen dort als Daten.
- **Abspielen** (`ui/feedback.ts`): Töne per Web Audio (Oszillator mit kurzem Ein- und Ausblenden, keine Audiodateien),
  Vibration per `navigator.vibrate`; fehlt eins, passiert nichts. Ungültige Züge höchstens alle 300 ms (Ziehen gegen
  eine Wand). Der AudioContext entsteht bzw. läuft wieder an bei `pointerup` und `keydown`, weil iOS Audio nur in einer
  Nutzergeste erlaubt.
- **Schalter** unter Profil › Darstellung, `localStorage` `knobelkiste-feedback` = `on`, Standard aus. Nur Züge über
  `dispatch` geben Rückmeldung, nicht Rückgängig, Wiederholen oder Neustart.

### Bühne und Hülle (M40)

- **Bühne** (`ui/views/play-stage.ts`, `playStage`): das spielbare Rätsel ohne Drumherum, also Geschichte des
  Ketten-Schritts, Spielfeld (`renderPlay`) und, wenn die Hülle keine eigene mitbringt, die Steuerleiste (Rückgängig,
  Wiederholen, Neustart; `controls: false` lässt sie weg).
- **Hülle:** alles drumherum und die Rückmeldung beim Lösen. `PlayViewModel.presentation` wählt sie, `playView`
  verteilt darauf. `"standard"` (`standardHull`) ist die bisherige Ansicht: Kopf, Stat-Kacheln, Seitenleiste,
  Gelöst-Sheet, Meldedialog; eingebettet im Editor (Probespielen) ohne Kopf. Weitere Hüllen: `"full"` (Vollbild,
  M41) und `"escape"` (Escape-Modus, M42).
- Die Präsentation gehört zum Spiel-Zustand, nicht zum Rätsel. Session, Timer, Fortschritt, Ranglisten, Weiterspielen
  und Rückmeldung (`updateSession` in `app/play.ts`) sind von ihr unabhängig; `showSolved` sagt nur, ob die Rückmeldung zum
  Lösen sichtbar ist. Die Plugins merken von der Hülle nichts.

### Vollbild beim Spielen (M41)

- **Modus in der Adresse** (`core/router.ts`): Rätsel-Routen (`play`, `shared`, `published`, `chain`, `daily`) dürfen
  `?mode=<wort>` tragen; `parseAddress` liefert `{ route, mode }`, ein unbekannter Modus heißt normale Ansicht, jeder
  andere Query-Teil führt wie bisher zur Startseite. `Route` selbst kennt keinen Modus: `isCurrent` vergleicht Routen
  über die Objekt-Identität, und ein Umschalten soll Rätsel und Versuch nicht neu laden. `enterAddress` (in `app/routes.ts`)
  setzt deshalb bei gleicher Route nur `AppState.mode`. Neue Teilen-Links (Teilen-Sheet, QR-Code, Link nach dem
  Veröffentlichen) tragen den Modus aus `linkMode(hasResult)`: `"escape"` für ein Rätsel mit Ergebnis (M42), sonst
  `"full"`. Alte App-Versionen schicken solche Links auf die Startseite; das ist
  in Kauf genommen, weil die App vor dem Livegang ist.
- **Hülle** `full` (`ui/views/play.ts`): eine Leiste oben (Verlassen, „Browserleisten ausblenden“, Rückgängig,
  Wiederholen, Neustart, 44-px-Icon-Knöpfe), die Bühne ohne eigene Steuerleiste und beim Lösen eine kleine Einblendung
  in einer Live-Region (`role="status"`) mit „Weiter“ (nächstes Level bzw. Ketten-Schritt, wieder im Vollbild) und
  „Vollbild verlassen“. Keine Zahlen, keine Uhr (sie misst weiter), keine Beschreibung, Rangliste oder Remixen.
  `presentationOf(state)` wählt die Hülle: Modus `full`, nicht beim Probespielen, nicht auf der Ketten-Übersicht.
- **Ein- und Ausschalten:** Knopf (Mehr-Menü, Seitenleiste am Desktop) und F legen einen Verlaufseintrag an, also
  beendet Zurück das Vollbild. „Verlassen“ geht dann zurück; nach einem Link oder „Weiter“ ersetzt es den Eintrag durch
  die Adresse ohne Modus. Nach dem Lösen zeigt die Standard-Hülle das Gelöst-Sheet, weil `showSolved` stehen bleibt.
- **Layout:** `.page.focus.full` ist `100dvh` hoch mit `safe-area`-Rändern. Das SVG des Bretts füllt die freie Fläche,
  die `viewBox` hält das Seitenverhältnis (alle Renderer rechnen Zeiger über `getScreenCTM`). Im Querformat stehen die
  Richtungsknöpfe neben dem Brett. Nonogramm und Quiz behalten ihr eigenes Layout.
- **Browser** (`ui/fullscreen.ts`): `requestFullscreen` nur in einer Nutzergeste (Knopf, F, „Browserleisten
  ausblenden“). Verlässt der Browser sein Vollbild selbst (Esc, Zurück-Geste), verlässt die App ihres auch; ein Flag
  verhindert, dass das ein zweites Zurück auslöst. Im Browser-Vollbild sperrt `navigator.keyboard.lock(["Escape"])`
  (Chrome, Edge, nur sichere Kontexte) die Taste für den Browser: Esc kommt bei der Seite an, und erst gehaltenes Esc
  beendet das Browser-Vollbild. Bricht ein Rätsel mit Esc einen Tastaturzug ab, verhindert es den Standard; sonst
  verlässt Esc das App-Vollbild (Shortcut `leaveFull`). Das iPhone kann kein Vollbild für Seiten, dort bleibt es beim
  App-Vollbild. Solange das Vollbild aktiv und die Seite sichtbar ist, hält ein Screen Wake Lock den Bildschirm an
  (nur in sicheren Kontexten; fehlt er, passiert nichts).
- **Fokus:** Am Desktop bekommt beim Einschalten das Spielfeld den Fokus, beim Ausschalten der Knopf „Vollbild“ in der
  Seitenleiste (`afterModeFocus`, `focusBoardNow`).

### Escape-Modus mit Ergebnis (M42)

- **Ergebnis:** `meta.result` (optional, getrimmt, höchstens `RESULT_MAX` = 500 Zeichen, leer = keins) legt der
  Ersteller im Editor fest (Feld „Ergebnis beim Lösen“ unter „Beschreibung, Sprache und Aussehen“). Es gehört zum
  Umschlag, nicht zu den Daten: keine neue `typeVersion`, und der `content_key` (`progressKey`) bleibt gleich.
  `preparePublication` übernimmt es ins veröffentlichte Dokument. Remixen („In meine Bibliothek kopieren“) übernimmt es
  nicht.
- **Anzeige** (`core/result.ts`, `parseResult`): Die Art ergibt sich aus dem Text. Ist das ganze Feld eine
  `https://`-Adresse ohne Leerzeichen und ohne Zugangsdaten, wird es ein Link (Knopf „Öffnen“, neuer Tab,
  `rel="noopener noreferrer"`, Domain aus `URL.hostname` sichtbar, Sonderzeichen also als Punycode). Ist es bis
  `CODE_MAX` = 12 Zeichen lang und ohne Leerzeichen, wird es groß als Code gezeigt; sonst als Text (Zeilenumbrüche
  bleiben). `http://`, `javascript:` und Adressen mitten im Text bleiben reiner Text.
- **Modus** `escape` (`core/router.ts`): wie `full`, aber nicht für Ketten-Routen (`modeFits`; `parseAddress` macht
  daraus die normale Ansicht, `formatAddress` lässt ihn weg). Ketten im Escape-Modus kommen mit dem Escape-Raum.
- **Hülle** `escape` (`ui/views/play.ts`): Leiste wie im Vollbild, aber ohne „Verlassen“; F und Esc schalten nichts um,
  `exitFull` greift nicht, und verlässt der Browser sein Vollbild, bleibt die App im Escape-Modus. Beim Lösen zeigt die
  Live-Region „Gelöst!“ und das Ergebnis (ohne Ergebnis nur „Gelöst!“), kein „Weiter“ und kein Gelöst-Sheet.
  Fortschritt, Bestwerte und Ranglisten-Einträge laufen wie in jeder Hülle. Wake Lock und Layout wie im Vollbild
  (`.page.full`).
- **Nur im Escape-Modus und beim Probespielen:** Normale Ansicht und Vollbild zeigen das Ergebnis nicht. Beim
  Probespielen steht es im Gelöst-Sheet („Ergebnis im Escape-Modus“); der Fokus liegt dort auf „Zurück zum Editor“,
  nicht auf einem externen Link.
- **Nicht geheim:** Das Ergebnis steht im Dokument, also im Teilen-Link und bei Galerie-Rätseln in der lesbaren
  Spalte `doc`. Die Hüllen zeigen, was in `PlayViewModel.result` steht, sobald gelöst ist. Ein späterer Server, der das
  Ergebnis erst nach geprüfter Zugfolge herausgibt (Escape-Raum, ROADMAP „Irgendwann“), würde `result` in diesem
  Moment füllen, statt es aus `meta` zu übernehmen.

### Escape-Räume: Datenformat und Logik (M43)

Ein Escape-Raum ist kein Rätseltyp, sondern bettet Rätsel ein; er liegt deshalb in `src/rooms/` und berührt den Core
bewusst (Regel 5). Alles dort ist rein und DOM-frei. Benennung im Code: das ganze Spiel ist der *escape room*, jeder
seiner Räume eine *scene* (in der Oberfläche „Raum“).

- **Dokument** `EscapeRoomDocument`: `{ format: 1, kind: "escape-room", version, meta, data }`. `meta` wie bei Rätseln
  (Titel, Datum, Autor, Beschreibung, Sprache, `verified` = vom Ersteller gewonnen). `data`:
  - `start` (Szene), optional `intro` und `victory` (Texte vor dem Start und beim Sieg);
  - `flags`: Schalter mit Namen; sie gehen nur an, nie aus;
  - `scenes`: Name, Bild (`{ builtin }`, `{ key }` wie bei Rätsel-Bildern oder ab M49 `{ compose }`), Text beim Betreten, Hinweise und
    `spots` (Klickbereiche: Rechteck in Prozent des 16:9-Bildes, mindestens `MIN_SPOT` = 5 × 9 %, Name für
    Screenreader, Bedingungen `{ flag, on }`, die alle gelten müssen, und eine Aktion);
  - `puzzles`: eingebettete Rätsel-Dokumente (mit `meta.result` aus M42) und Effekte beim Lösen (`onSolve`);
  - `locks`: Code-Schlösser mit Code, optionaler Frage und Effekten beim Öffnen (`onOpen`);
  - `views`: Detailbild, Text oder beides.
- **Effekte:** `puzzle`, `lock`, `view` öffnen etwas (höchstens eines pro Liste), `go`, `flag`, `win` wirken sofort.
  `onSolve` und `onOpen` dürfen keine Rätsel oder Schlösser öffnen, nur Ansichten.
- **Laden** (`loadEscapeRoom(raw, registry)`): prüft Hülle, Grenzen (`ROOM_LIMITS`: 20 Räume, 30 Bereiche pro Raum,
  30 Rätsel, 30 Schlösser, 50 Ansichten, 64 Schalter, 512 KB), eindeutige IDs und dass jeder Verweis existiert; jedes
  eingebettete Rätsel geht durch `loadDocument` (Fehler mit Pfad, z. B. `puzzles.1.doc: …`). Unbekannte Felder fallen
  weg, Texte werden getrimmt. Ob ein `builtin`-Bild existiert, prüft erst der Spieler (M44).
- **Codes:** ohne Leerzeichen, Groß- und Kleinschreibung egal (`normalizeCode`, `codeMatches`).
- **Fortschritt** (`applyEvent(data, progress, event)`): Ereignisse sind „Bereich angetippt“, „Rätsel gelöst“, „Code
  eingegeben“; Züge innerhalb eines Rätsels sind keine. `Progress` = aktuelle Szene (pro Spieler) und `Shared`
  (eingeschaltete Schalter, gelöste Rätsel, offene Schlösser, Sieg; sortierte Listen). Ein Ereignis, das nicht passt
  (Bereich gerade nicht antippbar, falscher Code, Rätsel ohne aktiven Bereich), wird mit `accepted: false` abgelehnt.
  „Gelöst“ und „Code“ gelten, wenn *irgendein* aktiver Bereich das Rätsel bzw. Schloss öffnet, egal in welcher Szene:
  In einer Gruppe steht jemand anders vielleicht woanders. Ein offenes Schloss führt beim Antippen seine `onOpen`-Effekte
  erneut aus (die offene Tür führt weiter), ein gelöstes Rätsel öffnet sich wieder (Ergebnis nachsehen).
- **Gruppe vorbereitet:** `Shared` wächst nur, `mergeShared` (Vereinigung) ist kommutativ, assoziativ und idempotent.
  Die Ereignisse zweier Spieler ergeben vereinigt denselben Stand wie ein Spieler mit allen Ereignissen (getestet).
- **Prüfung** (`checkEscapeRoom`): Breitensuche über die Zustände; sie nimmt an, dass jedes Rätsel gelöst und jeder
  Code bekannt ist. Ergebnis: `status` (gewinnbar, nicht gewinnbar, abgebrochen), `steps` (wenigste Aktionen bis zum
  Sieg), `deadEnds` (erreichbare Zustände, aus denen kein Sieg mehr möglich ist) und Probleme: kein Sieg vorhanden,
  nicht gewinnbar, Sackgassen, unerreichbare Räume, Bereiche, Rätsel, Schlösser und Ansichten, Schalter, die nie
  angehen, unverifizierte Rätsel und Codes, die in keinem Text, Ergebnis oder Hinweis vorkommen (vielleicht stehen sie
  auf einem Bild, daher nur ein Hinweis). Grenze 20 000 Zustände. Reicht sie nicht (viele Schalter in beliebiger
  Reihenfolge), folgt eine reduzierte Suche: Schritte, die nichts verderben können (gleiche Szene, kein Schalter, den ein
  Bereich aus braucht, der eigene Bereich braucht keinen Schalter aus), werden sofort ausgeführt, nur die übrigen
  verzweigen. Sie bleibt exakt für „gewinnbar“ und das Unerreichbare, kennt aber weder Sackgassen noch die wenigsten
  Aktionen (`null`).
- **Beispiel** (`examples.ts`): „Das Arbeitszimmer“, zwei Räume mit Lichterspiel (Ergebnis „3 1 4“), Tresor-Code, Tür,
  die erst nach dem Tresor aufgeht, Rangierspiel, das einen Schalter setzt, und Haustür zum Sieg. Texte vorerst nur
  Deutsch, die Bilder `study` und `hall` kommen mit M44.

### Escape-Raum spielen (M44)

- **Route** `#/room/<id>` (vorerst nur die Beispiele, je eines pro Sprache). Navigationsbereich „focus“, Seite mit
  `.page.full` wie das Vollbild; der Wake Lock gilt auch hier. Kein `?mode=`: Ein Escape-Raum hat immer seine eigene
  Bühne.
- **Zustand** `AppState.room` (`RoomState` in `app/state.ts`): Dokument, Speicherschlüssel, gespeichertes Spiel (`RoomSave`),
  was gerade offen ist (Schloss oder Ansicht), das laufende Rätsel, was ein gelöstes Rätsel beim Zurückkehren öffnet,
  Code-Eingabe, Hinweis-Dialog, Raumtext, „Bereiche zeigen“. Jede Änderung läuft über `applyEvent` (M43); die Ansicht
  rechnet nichts selbst.
- **Ansicht** (`ui/views/room.ts`): Leiste, Bühne in 16:9 (so groß, wie sie passt, über Container-Einheiten),
  Klickbereiche als absolut platzierte `<button>` mit `aria-label`, Dialoge (`sheet`) für Intro, Schloss, Ansicht,
  Hinweise und Sieg. Im Hochformat bis 600 px Breite deckt ein Hinweis „Handy drehen“ die Bühne ab (nur CSS).
- **Rätsel im Raum:** eigene Session in `RoomState.puzzle`, gezeichnet mit `playStage` (M40) in einer Leiste mit „Zurück
  zum Raum“. Es zählt nicht für Fortschritt, Ranglisten, Weiterspielen oder Tastenkürzel der normalen Spielansicht;
  Töne und Vibration gibt es. Beim Lösen meldet die App `{ kind: "solved" }` und zeigt das Ergebnis (`resultView` aus
  `play.ts`). Die Knöpfe, die beim Lösen erscheinen, sind abgesichert (`ui/components/press-guard.ts`): Viele Typen
  ziehen auf `pointerup`, und der folgende `click` träfe sonst den Knopf, der gerade unter dem Finger erschienen ist.
  Ein Klick zählt nur, wenn der Druck auf dem Knopf begann; Tastatur-Klicks (`detail` 0) immer. Dasselbe gilt für die
  Einblendung im Vollbild (M41) und den Ergebnis-Link im Escape-Modus (M42).
- **Speichern** (`rooms/save.ts`): `RoomSave` = Fortschritt, aufgedeckte Hinweise pro Raum, Intro gesehen, Startzeit
  (Wanduhr ab „Los geht’s“) und Zeit beim Sieg. Liegt im Meta-Speicher unter `room:<sha256(version, data)>`, ein
  geänderter Raum beginnt also neu. `parseRoomSave` prüft gegen den Raum. Die Startseite liest den Status der Beispiele
  („Angefangen“, „Entkommen“).
- **Nachladen:** `ui/room-chunk.ts` bündelt alles, was nur ein Escape-Raum braucht (Ansicht, Bilder, Logik, Beispiele,
  Speichern). Die App-Module importieren davon nur Typen und laden den Teil per `import()` (`loadRoomChunk`), beim Öffnen eines
  Raums und auf der Startseite, die damit ihre Karten zeichnet. Der Service Worker (Netz zuerst, Cache als Rückfall)
  legt ihn beim ersten Laden ab; ohne Verbindung und ohne Cache meldet der Raum `roomUnavailable`.
- **Standardbilder** (`ui/room-images.ts`): `study`, `hall`, `cellar`, `lab` als SVG-Zeichnungen (1600 × 900) im Code,
  Platzhalter. Eigene Bilder (`{ key }`) zeigt die Ansicht über eine `ImageSource`; die liefert erst der Editor (M45).

### Escape-Raum-Editor (M45)

- **Speicher:** eigene Escape-Räume als `RoomRecord` (`id`, `doc`, `updatedAt`) im Meta-Speicher unter
  `escape-room:<id>` (`listRooms`, `getRoom`, `putRoom`, `deleteRoom` in `core/storage.ts`), ohne neue DB-Version. Seit
  M48 synchronisiert (siehe dort).
- **Entwürfe:** `loadEscapeRoom(raw, registry, { draft: true })` erlaubt, was ein Ersteller nach und nach ausfüllt
  (leere Namen und Codes, Bereiche ohne Aktion, leere Ansichten, Rätsel-Entwürfe); Struktur, Grenzen und Verweise prüft
  es wie immer. `draftProblems` (`rooms/edit.ts`) listet genau das, was ohne `draft` scheitern würde.
- **Bearbeiten** (`rooms/edit.ts`): reine Funktionen für Räume, Bereiche (`clampRect`, `rectBetween`), Schalter,
  Schlösser, Ansichten und Rätsel. Löschen räumt Verweise mit auf (Bedingungen, Effekte, Startraum).
  `allowedEffects` sagt, welche Effekte eine Liste noch aufnehmen darf. `roomImageKeys` sammelt die eigenen Bilder.
- **Zustand** `AppState.roomEditor` (`app/room-editor.ts`): Entwurf, verifizierte Daten (Vergleich per Referenz wie bei Rätseln),
  gewählter Teil, Raum und Bereich, Rätsel-Auswahl offen. Jede Änderung läuft als `change(update)` über eine Funktion aus
  `rooms/edit.ts`; gespeichert wird 0,4 s nach der letzten Änderung und beim Routenwechsel. Entwurfs-Probleme und
  Prüfung (`checkEscapeRoom`) sind pro Datenobjekt in einer `WeakMap` zwischengespeichert.
- **Ansicht** (bis M49 `ui/views/room-editor.ts`, im nachgeladenen Teil): Teile links, Inhalt in der Mitte, Prüfung
  rechts; zuerst für den Desktop (bewusste Ausnahme von Regel 6). Seit M50 neu aufgebaut, siehe dort. Bereiche auf der Bühne mit Pointer Events (Aufziehen,
  Verschieben, Größe) und Tastatur.
- **Probespielen:** `AppState.room` mit `test` (Startpunkt und die Daten zum Zeitpunkt des Starts); die Raum-Ansicht
  zeigt dann „Zurück zum Editor“ und speichert nichts. Ein Sieg vom Start setzt `verifiedData` auf genau diese Daten.
- **Bilder:** Szenenbilder werden vor dem Speichern auf 16:9 zugeschnitten (`cropTo16x9` in `ui/image-encode.ts`), dann
  wie alle Bilder kodiert. `removeUnusedImages` behält die Bilder der Escape-Räume und löscht nichts, wenn es einen
  Raum nicht lesen kann.
- **Spielen eigener Räume:** `#/room/<id>` lädt ein Beispiel oder einen eigenen Raum (streng); ein Entwurf führt mit
  Hinweis in den Editor.

### Escape-Räume teilen und in der Galerie (M46)

- **Datenbank** (`0016_rooms.sql`): Tabelle `rooms` wie `puzzles` (Dokument, `content_key` eindeutig, Titel,
  Beschreibung, Sprache, ausgeblendet, Spiel- und Meldezähler, Autorname und Suchtext wie in M37) plus `cover` (das Bild
  des Startraums, `{ builtin }` oder `{ key }`), `scene_count`, `puzzle_count` und `min_steps`. Die Galerie lädt nie
  ganze Dokumente (bis 512 KB), nur diese Spalten. Einfügen nur über `publish_room` mit der Service-Rolle, höchstens 5
  pro Tag; Autoren ändern Titel und Beschreibung oder löschen (zurückziehen). `reports.room_id` als dritte Art Ziel,
  ab drei Meldungen ausgeblendet; `mod_release_room`, `mod_hide_room`, `register_room_play` wie bei Ketten.
- **Veröffentlichen:** dieselbe Edge Function `publish`; ein Dokument mit `kind: "escape-room"` geht an
  `prepareRoomPublication` (`rooms/publish.ts`): Titel und Beschreibung, `loadEscapeRoom` streng (kein Entwurf), vom
  Ersteller gewonnen, jedes eingebettete Rätsel vom Ersteller gelöst, mit genug Kontrast und vom Solver nicht als
  unlösbar erkannt (alle Solver teilen sich 40 000 Knoten, mindestens 2 000 je Rätsel, wegen der 2 s CPU), und
  `checkEscapeRoom` muss „gewinnbar“ ergeben. Autor und Beschreibung wandern in Spalten. `content_key` ist der Hash aus
  `roomSaveKey`, der Spielstand auf dem Gerät gilt also auch für den veröffentlichten Raum. Fehler zu einem
  eingebetteten Rätsel nennen dessen ID (`{ error, message }`), die App zeigt den Namen. Eigene Bilder (höchstens 20,
  `roomImageKeys`) kommen base64 mit und landen unter `quiz-images/<room id>/<key>`; scheitert ein Upload, wird der Raum
  wieder gelöscht. `cleanup-images` behält Ordner, zu denen ein Rätsel *oder* ein Raum existiert. Die App prüft vor dem
  Senden mit demselben Code.
- **Teilen per Link:** `#/e/<code>`, derselbe Codec wie Rätsel-Links (`encodeValue`/`decodeValue` in `core/share.ts`).
  Nur ohne eigene Bilder und nur bis `MAX_CODE_LENGTH`; sonst sagt das Teilen-Fenster, dass es über die Galerie geht.
  Das Beispiel ergibt einen Link von gut 1 600 Zeichen, passt also noch in einen QR-Code. Escape-Räume haben keinen
  `?mode=`, sie öffnen immer auf ihrer Vollbild-Bühne.
- **Spielen:** `#/r/<id>` lädt den Raum (Titel aus der Spalte, er kann sich geändert haben), Bilder über die
  öffentliche URL, zählt einen Spielstart pro Gerät. `RoomState.source` sagt, woher der Raum kommt (eigen/Beispiel,
  Link, Galerie). Für Link und Galerie gibt es ein Info-Fenster (Knopf in der Leiste): Autor, Alter, Räume, Spiele,
  Beschreibung, Teilen und Melden (`subject: "room"` im Melde-Dialog, ohne den Grund „nicht lösbar“).
- **Galerie:** dritte Ansicht `view=rooms` mit Sprache, Suche und den Sortierungen „neu“ und „meistgespielt“. Karten
  (`ui/components/room-card.ts`, auch auf der Startseite) zeigen das Titelbild; ob ein Raum auf diesem Gerät angefangen
  oder gewonnen ist, liest die App aus dem gespeicherten Spiel `room:<content_key>`, ohne den Raum zu laden.
- **Konto und Moderation:** „Meine Escape-Räume“ (Titel/Beschreibung ändern, zurückziehen); die Moderationsliste
  enthält Räume (ohne Dokument, ein Klick öffnet den Raum).

### Escape-Räume gemeinsam spielen (M47)

- **Idee:** Jeder spielt am eigenen Handy. Geteilt wird nur `Shared` (Schalter, gelöste Rätsel, offene Schlösser,
  Sieg); weil es nur wächst, ist der Stand der Runde die Vereinigung. Wo jemand steht und welche Hinweise er gesehen
  hat, bleibt auf seinem Gerät (gespeichertes Spiel `round:<Code>`, getrennt vom Alleinspiel). Nur veröffentlichte
  Räume, nur online.
- **Runde** (`0017_rounds.sql`): Tabellen `room_rounds` (Raum, Gastgeber, Code, Schalter/Rätsel/Schlösser als Arrays,
  `won_at`, Ereigniszähler), `room_round_players` (Name, SHA-256 des Spieler-Tokens, zuletzt gesehen) und
  `room_round_news` (wer was gelöst hat). Kein Client darf die Tabellen lesen oder schreiben; alles geht über
  Funktionen. Runden laufen 24 Stunden (danach keine Ereignisse und kein Beitritt mehr), `cleanup_rounds()` löscht sie
  nach zwei Tagen (aufgerufen vom täglichen `cleanup-images`). Ein zurückgezogener Raum nimmt seine Runden mit.
- **Starten** nur angemeldet (höchstens 10 Runden pro Tag und Konto), **beitreten** ohne Konto mit dem Code (sechs
  Zeichen ohne 0/O/1/I, `#/j/<Code>` als Link und QR-Code, in der Galerie bei „Escape-Räume“ auch zum Eintippen),
  höchstens 8 Mitspieler. Beim Beitreten vergibt der Server ein zufälliges Token (32 Byte) und speichert nur dessen
  Hash; die App legt es unter `round-session:<Code>` ab, so geht es nach dem Neuladen ohne neuen Beitritt weiter.
- **Ereignisse** (Edge Function `round`, `src/server/round-handler.ts`): Die App schickt nur Ereignisse, die `Shared`
  verändert haben, jeweils mit der Szene, in der der Spieler stand (`GroupEvent`). Der Server lädt den Raum,
  spielt sie mit `applyGroupEvents` (`rooms/group.ts`) auf dem Stand der Runde nach und vereinigt, was gilt
  (`round_merge`, mit Zeilensperre); dazu Meldungen „gelöst“, „geöffnet“, „entkommen“. Die Szene prüft er nur auf
  Existenz: Wer schummeln will, kann das Dokument ohnehin lesen (Codes stehen darin, siehe „Nicht geheim“).
- **Abgleich:** alle 3 Sekunden `round_state(token, since)` per PostgREST (keine Edge Function, also billig), nur bei
  sichtbarer Seite und sofort beim Zurückkehren. Er liefert Stand, Mitspieler und neue Meldungen; die App vereinigt den
  Stand mit ihrem (nie kleiner) und zeigt Meldungen anderer kurz als Hinweis über dem Bild. Bestätigt der Server
  Ereignisse, ist der lokale Stand der des Servers plus noch unbestätigte Ereignisse; was der Server ablehnte (ein
  Bereich, den ein anderer gerade per Schalter ausgeblendet hat), verschwindet so wieder. Ohne Verbindung bleiben die
  Ereignisse liegen und gehen mit dem nächsten Abgleich raus.
- **Spieler:** Die Uhr ist die der Runde (ab dem Start, auf allen Handys gleich); kein „Neu starten“. Die Leiste zeigt
  statt des Info-Knopfs einen Knopf mit der Zahl der Mitspieler; das Info-Fenster hat dann Code, Mitspieler (wer länger
  als 30 Sekunden nicht abgefragt hat, gilt als „gerade nicht da“), Einladen (Teilen-Fenster mit Code und QR-Code) und
  Verlassen (löscht den eigenen Eintrag, der gemeinsame Fortschritt bleibt). Gewinnt einer, sehen alle den Sieg.

### Escape-Räume synchronisieren (M48)

- **Was:** eigene Escape-Räume (mit Löschungen und ihren Bildern) und der Spielstand in Räumen (`room:<Inhaltsschlüssel>`,
  also auch in Beispiel-, Galerie- und geteilten Räumen). Nicht: der Stand in Runden (M47), der gehört dem Server der
  Runde.
- **Räume** wie Rätsel (M27): Die neuere Änderung gewinnt, Löschen hinterlässt einen Grabstein. Markierung und Grabstein
  heißen `r:<id>` (im selben Store wie die der Rätsel, deren ids keinen Doppelpunkt haben). `core/sync.ts` lädt dafür
  keine Raum-Logik: Vom Server kommt ein Raum, wenn sein Dokument `kind: "escape-room"` hat; geprüft wird er beim Öffnen.
  Nur die Bilder eines Raums brauchen die Logik (`roomImageKeys`, auch die der eingebetteten Quiz): `app/sync.ts` reicht
  `roomImageKeysOf` herein, das den Raum-Chunk lädt; ohne ihn (offline, nicht im Cache) wartet der Raum auf den
  nächsten Sync.
- **Spielstände** (`mergeRoomSave`, rein und getestet): Was irgendwo erreicht wurde, zählt, wie im Gruppenspiel
  (Schalter, gelöste Rätsel, offene Schlösser, Sieg), dazu je Raum die meisten gezeigten Hinweise und die gesehene
  Einleitung. Die Uhr läuft ab dem frühesten Start, ein Sieg zählt zu seinem frühesten Zeitpunkt. Die Szene bleibt die
  des Geräts. „Neu starten“ setzt `resetAt`; ein späterer Neustart gewinnt als Ganzes, sonst würde das Zusammenführen
  den alten Stand zurückholen. Der Server führt nicht zusammen: Er behält den zuletzt gesendeten Stand, ein Gerät, das
  ihn holt, führt ihn mit seinem zusammen und sendet das Ergebnis, wenn es mehr enthält. Die Markierung `s:<Schlüssel>`
  setzt `putRoomSave` nur, wenn sich mehr als die Szene geändert hat (`roomSaveStamp`), damit nicht jeder Schritt
  gesendet wird. Ist ein Raum offen, während ein Sync seinen Stand ändert, übernimmt ihn die Ansicht
  (`reloadRoomSave`).
- **Server** (`0018_sync_rooms.sql`): Tabellen `sync_rooms` (wie `sync_puzzles`, bis 512 KB je Dokument) und
  `sync_room_saves` (bis 16 KB), dieselbe Änderungsnummer wie Rätsel und Fortschritt, also ein Cursor. `sync_push`
  bekommt `rooms` (je Aufruf höchstens 4) und `saves` (höchstens 100); abgelehnte Räume kommen mit `kind: "room"`
  zurück. Die App sendet beide nur, wenn sie welche hat, so geht der Aufruf auch ohne die Migration. `sync_pull` behält
  seine Spalten (Raum: `doc`, `updated_at`, `deleted`; Spielstand: `id` = Schlüssel, `doc` = Stand) und liefert höchstens
  4 Räume je Seite (bis 2 MB); Zeilen hinter dem letzten davon bleiben für den nächsten Aufruf, damit keine übersprungen
  wird. Deshalb holt die App weiter, solange eine Seite voll ist oder so viele Räume enthält.
- **Ältere Apps** ignorieren die neuen Arten, schieben ihren Cursor aber darüber hinweg. `SyncMeta` hat deshalb eine
  `version`; fehlt sie, holt das Gerät einmal alles neu.
- **Grenzen** (`SYNC`): 20 Räume pro Konto (100 Zeilen mit Grabsteinen), 500 Spielstände, 400 statt 100 Bilder (ein Raum
  hat bis zu 20). Schlimmster Fall pro Konto: 20 × 512 KB = 10 MB Datenbank und 400 × 200 KB = 80 MB Storage; typische
  Räume sind 20–100 KB groß.
- **Abgelehnte Räume** zeigt das Profil getrennt von Rätseln (`syncRejectedRooms`). „Vom Gerät entfernen“ löscht auch
  Räume und Spielstände (`clearLocal`), „In mein Konto übernehmen“ markiert sie (`markAllDirty`). `cleanup-images`
  zählt die Bilder synchronisierter Räume mit (`roomImageKeysOf`, Seiten zu 5 Dokumenten).
- **Bibliothek:** Der Hinweis „werden nicht synchronisiert“ entfällt. Ein Laden der Bibliothek, das ein späteres
  überholt, verwirft sein Ergebnis; nach einem Sync wird sie auch neu geladen, wenn sie noch lädt (sonst zeigte sie den
  Stand von vor dem Sync, im Browser-Test aufgefallen: ein auf einem Gerät gelöschter Raum blieb auf dem anderen
  sichtbar).

### Raumbaukasten (M49)

- **Idee:** Ein Szenen- oder Ansichtsbild kann aus Bauteilen bestehen, `{ compose: { wall, floor, ceiling, left?,
  right?, items } }` (`rooms/compose.ts`). Gespeichert werden nur IDs und Farben (`{ part, color }`), ein volles Bild
  hat unter 1,5 KB, braucht keinen Upload und funktioniert auch in Links.
- **Perspektive** (`PERSPECTIVE`, „Guckkasten“): ein Fluchtpunkt bei (800, 270) im 1600 × 900-Bild, die Rückwand ist
  das Bild um ihn auf 0,7 verkleinert (x 240–1360, y 81–711; in Prozent x 15–85, y 9–79). Boden, Decke und
  Seitenwände laufen auf den Fluchtpunkt zu (`room-parts.ts` rechnet mit einer Tiefe von 1 = Bildebene bis 1/0,7 =
  Rückwand). Ohne Seitenwände füllt die Rückwand die ganze Breite; Seitenwände liegen darüber, die rechte ist die
  gespiegelte linke.
- **Teile:** 4 Rückwände (Putz, Vertäfelung, Mauerwerk, Fliesen), 3 Böden (Dielen, Schachbrett, Steinplatten), 2 Decken
  (glatt, Balken), 2 Seitenwände (glatt, mit Fenster) und 13 Gegenstände. Jedes Teil hat eine Standardfarbe aus der
  Palette `COLORS` (14 Farben); die Zeichnung leitet hellere und dunklere Töne daraus ab (`shade`). Ein neu gewähltes
  Teil bringt seine Standardfarbe mit, außer man hat die Farbe vorher selbst geändert.
- **Gegenstände** `{ part, x, color, flip? }`: `ITEM_BOX` legt Breite, Höhe und Unterkante fest (meist an der
  Bodenlinie, Bild und Fenster höher, die Lampe hängt von der Decke). Man verschiebt sie nur seitlich; `x` ist die Mitte
  in Prozent und bleibt so, dass der Gegenstand ganz im Bild ist (`clampItemX`, auf 0,1 % gerundet). Die Reihenfolge der
  Liste bestimmt, was vorn liegt; ein Teppich kommt beim Hinzufügen nach hinten. Höchstens 16 je Bild. `itemRect` gibt
  den Kasten in Prozent wie eine Tippfläche (für später: „Tippfläche auf Gegenstand legen“). Zustände (offen/zu) kamen
  mit M55 dazu.
- **IDs für immer:** Eine ID bekommt nie eine andere Bedeutung, nur eine bessere Zeichnung. Laden ist tolerant: IDs in
  der richtigen Form, die diese Version nicht kennt (von einer neueren App), bleiben erhalten; gezeichnet wird dann das
  erste Teil des Platzes bzw. die Standardfarbe, ein unbekannter Gegenstand fehlt. So braucht ein neues Teil keine neue
  Formatversion. Veröffentlichen nimmt nur bekannte Teile (`unknownParts`, sonst `invalid-document`), weil der Server
  immer die neueste Version hat.
- **Version:** `ROOM_VERSION` war mit M49 2 (seit M55 3, seit M56 4, seit M57 5), aber ein Raum wird mit der niedrigsten Version gespeichert, die seine Daten fasst
  (`roomVersion`): 2 nur mit gebautem Bild, 3 mit Zuständen oder Licht, 4 mit Inventar, 5 mit Symbol-Schlössern. Der Spielstand-Schlüssel enthält die Version; ein pauschaler Wechsel auf 2
  hätte alle Spielstände und die Verbindung zu veröffentlichten Räumen (Inhaltsschlüssel) gekappt. Ältere Apps öffnen
  weiter alle Räume ohne gebautes Bild und melden bei den anderen „neuere Version“. `roomSaveKey` rechnet die Version
  aus den Daten, nicht aus dem Feld, und der Editor setzt sie bei jeder Änderung.
- **Ein Bild, genau eine Art:** `{ builtin }`, `{ key }` und `{ compose }` schließen sich aus; ein Bild mit zwei davon ist
  ungültig (vorher wurde ein zusätzliches Feld still übergangen).
- **Galerie:** Das Titelbild ist das Bild der Startszene, also auch ein gebautes. `0019_room_cover.sql` hebt die Grenze
  der Spalte `cover` von 200 Byte auf 4 KB; `parseCover` liest es tolerant wie oben.
- **Editor:** „Raumbild bauen“ steht in der Bildauswahl neben den Standardbildern. Darunter der Bereich „Raumbild“: je
  Platz die Teile als kleine Vorschau (der Raum ohne Gegenstände mit diesem Teil) und die Farben, dann die Gegenstände
  als Vorschaubilder zum Hinzufügen, die vorhandenen als Chips und für den gewählten Position (Regler), Farbe,
  Spiegeln, nach vorn/hinten und Entfernen. Über dem Bild schaltet „Ziehen ändert: Bereiche | Gegenstände“ um; in
  „Gegenstände“ zieht man sie seitlich (oder Pfeiltasten), die Tippflächen sind dann nur blass zu sehen. Beim
  Hinzufügen schaltet der Editor auf „Gegenstände“. Ansichten haben denselben Bereich, nur ohne Ziehen im Bild.
- **Zeichnen:** `drawnPicture` (`room-images.ts`) zeichnet Standard- und gebaute Bilder für Spiel, Editor, Karten und
  Galerie. Die Teile sind Platzhalter im Stil der Standardbilder; der Raum-Chunk wuchs von 68,7 auf 87,5 kB (gzip 26,7
  kB), das Haupt-Bundle blieb bei 325 kB.

### Escape-Raum-Editor, überarbeitet (M50)

Nach der UX/UI-Übergabe in `docs/escape-editor-handoff/` (`ESCAPE_EDITOR_SPEC.md`). Datenformat, Spiellogik und
`checkEscapeRoom` sind unverändert; nur `hiddenCodes` ist aus der Prüfung herausgezogen, damit der Editor dieselbe Regel
für „Woher kennen Spieler den Code?“ nutzt.

- **Leitideen:** Die Bühne ist immer sichtbar. Es gibt genau eine Auswahl (`Selection` in `rooms/selection.ts`: Fläche,
  Raumbild mit Gegenstand, Rätsel, Schloss, Ansicht, Schalter-Übersicht, Story; `null` = der Raum auf der Bühne), und das
  Eigenschaften-Panel zeigt genau sie. Struktur, Bühne und Panel leiten alle Hervorhebungen daraus ab. Die alten Tabs
  entfallen; `validSelection` fängt Auswahlen ab, die nach Rückgängig oder Löschen nicht mehr existieren.
- **Zustand** `RoomEditorState` (`app/state.ts`): Entwurf und `history` (eine `EditorSession<EscapeRoomDocument>` aus
  `core/editor-session.ts`), Szene auf der Bühne, `mode` (`areas` | `picture`), `sel`, Suche, zugeklappte Räume, Reiter,
  offene Panels und `checkedData`. Jede Änderung läuft über `change(update, group)`: Änderungen mit derselben Gruppe
  hintereinander sind ein Rückgängig-Schritt (ein Ziehvorgang, Tippen in einem Feld, Pfeiltasten auf einer Fläche, ein
  neues Objekt samt Effekt). Weil `verifiedData` per Referenz verglichen wird, ist ein Raum nach Rückgängig bis zum
  gewonnenen Stand wieder verifiziert. Tastenkürzel-Kontext `room` (Strg+Z, Strg+⇧+Z/Strg+Y, P, ?).
- **Verweise** (`rooms/refs.ts`): `buildRefs` baut pro Datenstand einen Index „Ziel → Quellen“ (Effekte von Flächen,
  `onSolve`, `onOpen`; Bedingungen der Flächen für Schalter). Er liefert „Verwendet in“, „Geht an durch / Abgefragt in“,
  die Kurzinfos im Baum, die rosa Markierung auf der Bühne (`referringSpots`, auch über ein Schloss oder Rätsel hinweg)
  und die Zahl in den Rückfragen beim Löschen (`refCount`).
- **Prüfung** (`rooms/issues.ts`): `collectIssues` macht aus `draftProblems` und `checkEscapeRoom` eine Liste mit Ebene
  (muss behoben werden: Entwurfs-Probleme, kein Sieg, nicht gewinnbar; sonst Hinweis), Ziel für „Zeigen“ und bei „nicht
  gewinnbar“ der Ursache, soweit sie in den Daten liegt (ein Schalter, den eine Fläche braucht, den aber nichts
  einschaltet). Dazu zwei Hinweise nur im Editor: Raum ohne Text beim Betreten, Raum ohne Hinweise. `checkStatus`
  (Probleme · Spielbar · Verifiziert) und `checkStage` (1–4) für Kopfzeile und Prüf-Panel. Die Prüfung läuft 0,3 s nach
  der letzten Änderung (`checkedData`), nicht bei jedem Schritt eines Ziehvorgangs; Entwurfs-Probleme (für Probespielen)
  gelten sofort.
- **„Ignorieren“** beim Code-Hinweis steht in `meta.codeHintsIgnored` (Schloss-IDs). Das ist bewusst nicht Teil von `data`:
  Spielstand- und Inhaltsschlüssel bleiben gleich, ältere Apps verwerfen das unbekannte Feld, `loadEscapeRoom` behält nur
  gültige IDs (sonst wird das Feld still verworfen, der Raum lädt trotzdem). Keine neue Formatversion nötig.
- **Ansicht** (`ui/views/room-editor/`, im Raum-Chunk): `topbar`, `outline` (mit `rail` fürs Tablet), `stage` (Flächen
  und Gegenstände als HTML-Knöpfe in Prozent über dem SVG, Pointer Events mit Capture, unter 4 px zählt als Klick,
  Griffe bei Touch 44 px), `inspector` mit `inspector-scene` (Fläche, Raum, Raumbild mit Baukasten) und
  `inspector-objects` (Schloss, Ansicht, Rätsel, Schalter, Story), `effect-chain`, `check-panel`, `menu` (Dropdowns und
  Kontextmenü auf einem gemeinsamen Popover, auch per langem Drücken), `ops` (Duplizieren, Löschen mit Rückfrage,
  Umbenennen). Neue Funktionen: „Tippfläche darauf“ (`spotOverItem`), „Gegenstück ‚wenn an‘“ (`counterpartSpot`),
  Positionsfelder in Prozent, Tasten N, Strg+D, Entf, Esc, Tab, Alt+↑/↓ für Effekte, Ansage der Position per
  `aria-live`. Nach „Raum wechseln“ und „Sieg“ bietet die Effekt-Kette nichts mehr an (`addableEffects`), auch wenn die
  Logik es erlauben würde.
- **Layout** (`room-editor.css`, nach `styles.css` in `index.html`, damit die Rücksetzungen in `:where(.ree)` die
  Grund-Styles der App schlagen): ab 1200 px Struktur · Bühne · Panel; 768–1199 px Symbolleiste mit Flyout und Panel
  rechts mit Reitern (ausblendbar); darunter Struktur als Panel von links (der Rest ist dann `inert`) und Eigenschaften
  als nicht modales Fenster von unten (Kurzfassung für Flächen, Leiste „+ Fläche“/„Raum“, Raumbild unter der Bühne). Die
  Ausnahme „Editor nur für den Desktop“ aus Phase 6 entfällt.
- **Größe:** Raum-Chunk 87,5 → 140 kB (gzip 26,7 → 40,8 kB), Texte je Sprache +10 kB, Haupt-Bundle +2,5 kB. Das CSS des
  Editors liegt mit im Start-CSS (77,6 → 108 kB, gzip 13,9 → 18,9 kB); nachladen ginge nur, wenn der Service Worker auch
  CSS-Teile vorab speichert.

### Zustände und Licht im Escape-Raum (M55)

- **`Stateful`** `{ state?, changes?: { flag, state }[] }` steht an Gegenständen des Raumbaukastens und als `light` an einer
  Szene. Es gilt der letzte Eintrag, dessen Schalter an ist, sonst der Zustand am Anfang (`stateNow`); höchstens drei
  Änderungen. Der Normalfall wird nicht gespeichert. Es gibt also keinen neuen Spielstand: alles folgt den Schaltern und
  stimmt damit auch in der Runde.
- **Zustände** je Teil in `ITEM_STATES` (z. B. Tresor offen, Vitrine leer, Bild zur Seite, Lampe aus), dazu für jedes
  `gone` (verschwunden). **Licht** in `LIGHTS`: normal, dunkel, Kerze, Notlicht; eine CSS-Ebene über dem Bild, auch über
  eigenen Fotos, unter den Tippflächen. IDs gelten wie bei den Teilen für immer: Unbekannte bleiben beim Laden
  erhalten, Veröffentlichen lehnt sie ab. Schalter, auf die ein Zustand verweist, müssen existieren.
- **Titelbild:** `atStart` löst die Zustände auf und lässt die Änderungen weg; so bleibt die Spalte `cover` unter 4 KB, ohne
  Migration.
- **Editor:** Auswahlfelder „Zustand am Anfang“ und „Mit Schalter ändern“ (`states.ts`). Gezeigt wird der Anfang; ein
  verschwundener Gegenstand ist blass zu sehen, damit man ihn noch greifen kann, und das Licht ist schwächer. „Abgefragt in“ bei den
  Schaltern nennt auch Gegenstände und Licht (`lookRefs`); ein gelöschter Schalter nimmt seine Änderungen mit.

### Inventar im Escape-Raum (M56)

- **`things`** `{ id, name, icon, have, used?, text? }`: im Inventar, sobald der Schalter `have` an ist, bis `used` angeht
  (`inventory`). Gespeichert, synchronisiert und geteilt werden nur die Schalter; eine Runde hat deshalb ein gemeinsames
  Inventar. Höchstens 20, Symbole in `THING_ICONS`. Ohne Gegenstände fehlt das Feld, der Spielstand-Schlüssel alter
  Räume bleibt gleich.
- **`needs`** `{ thing, text? }` an einer Fläche: Das Ereignis `spot` trägt den Gegenstand in der Hand (`thing`), `needMet`
  prüft ihn. Ist er schon verbraucht, wirkt die Fläche ohne ihn: Die aufgeschlossene Tür bleibt offen, und niemand kann
  sich aussperren. Ein Schloss oder Rätsel hinter so einer Fläche geht erst, wenn der Gegenstand gefunden wurde
  (`canOpen`).
- **Prüfung:** Die Suche benutzt an jeder Fläche den richtigen Gegenstand, sobald er gefunden ist. Codes in Texten von
  Gegenständen gelten als auffindbar.
- **Spiel:** Das Inventar steht neben dem Bild (im Hochformat darunter), nur in Räumen mit Gegenständen. Antippen nimmt einen
  Gegenstand in die Hand und zeigt seinen Text, der nächste Tipp auf eine Fläche benutzt ihn. Was man in der Hand hat
  (`held`), steht nur im Speicher.
- **Editor:** Abschnitt „Inventar“ in der Struktur und Karte „Braucht Gegenstand“ an der Fläche (`things.ts`). Ein neuer
  Gegenstand bringt seinen Schalter „… gefunden“ mit; der wird mit umbenannt, solange er noch so heißt. Löscht man den
  Schalter, verschwindet auch der Gegenstand.
- **Server:** `publish` und `round` müssen mit dieser Version laufen, bevor Räume mit Inventar veröffentlicht oder gemeinsam
  gespielt werden. Eine Migration ist nicht nötig.

### Schlösser mit Symbolen (M57)

- `Lock.kind` (`directions` oder `colors`, fehlt = Text). Der Code ist eine Zeichenkette mit einem Buchstaben je Symbol
  (`LOCK_SYMBOLS`, höchstens 12), Vergleich und Ereignis `code` sind also dieselben wie bei Text. Beim Wechsel der Art leert
  `setLockKind` den Code. Formatversion 5.
- Eingabe in Spiel und Editor: `ui/components/symbol-code.ts`. Farben haben immer auch ihren Namen, nie nur die Farbe.
- `hiddenCodes` sucht Richtungen als Pfeile (↑→↓←) in den Texten. Farben prüft es nicht: Ihre Namen hängen von der Sprache ab.

### Animationen und Geräusche im Escape-Raum (M58)

- `RoomState.seen` sind die Schalter, deren Wirkung das Bild schon gezeigt hat. Liegt ein Fenster oder Rätsel davor, wird
  das Bild mit `seen` gezeichnet; danach gehen die neuen Schalter als `Look.fresh` ein: `placedItem` zeichnet alten und
  neuen Zustand übereinander, CSS blendet. Nach 900 ms wird `seen` nachgezogen. Tippflächen folgen immer sofort dem echten
  Stand. So sieht man auch Änderungen, die ein Mitspieler in der Runde auslöst.
- Geräusche in `core/feedback.ts` (`found`, `change`, `door`), nur mit eingeschalteten Rückmeldungen und höchstens eines je
  Schritt. „Weniger Bewegung“ schaltet die Animationen ab.

### Fertige Räume im Raumbaukasten (M59)

`rooms/templates.ts` enthält acht eingerichtete Räume (`ROOM_TEMPLATES`, reine Daten): Arbeitszimmer, Flur, Keller und
Labor sind aus Teilen nachgebaut, dazu kommen Bibliothek, Schatzkammer, Salon und Dachboden. Der Editor zeigt sie im
Baukasten als „Fertige Räume“ samt leerem Raum. Ein Raum speichert immer eine Kopie des Bildes, nie die ID der Vorlage;
Vorlagen dürfen sich also jederzeit ändern. Wer von „Vorlage“ auf „Baukasten“ wechselt, bekommt die nachgebaute Fassung
statt eines leeren Raums. Die Dinge stehen dort ungefähr an derselben Stelle, Tippflächen müssen höchstens etwas
verschoben werden.

### Zweiter Beispielraum (M60)

„Die Villa des Erfinders“ (`rooms/example-villa.ts`, `room-villa` und `room-villa-en`) zeigt, was der Baukasten kann:
gebaute Bilder mit Zuständen, Licht, Inventar, Richtungs-, Farb- und Zeitschloss. Der Aufbau steht einmal im Code, die
Texte je Sprache; Tippflächen werden aus den Gegenständen berechnet (`itemRect`). `examples.test.ts` prüft für jeden
Beispielraum: ladbar, gewinnbar, keine Probleme, gleicher Aufbau in beiden Sprachen. Der erste Raum bleibt unverändert,
sonst gingen dessen Spielstände verloren.

### Lösung im Editor ansehen (M52)

- Im Prüf-Panel steht die Stufe aus der kleinsten Zugzahl (`levelFromMoves`, dieselbe wie auf den Karten). „Lösung ansehen“
  spielt die Zugfolge ab, die die Prüfung ohnehin berechnet hat; ein zweites Rechnen gibt es nicht.
- `core/solution.ts` (rein): eine Spiel-Session, in der alle Züge schon gemacht sind; „vor“ und „zurück“ laufen durch ihre
  Historie. Sie ist nie der eigene Versuch, zählt also nicht als selbst gelöst. Das Spielfeld ist das `renderPlay` des
  Typs, ohne dass Züge ankommen. Ansicht: `ui/components/solution-dialog.ts`, Aktionen: `app/solution.ts`.

### Hinweis im Spiel (M53)

- **Schnittstelle:** `solve(data, limits, from)` sucht ab einem Zustand. Alle Typen mit Solver können das; ein Test prüft
  für jedes Beispiel, dass aus der Mitte einer kürzesten Lösung genau der Rest fehlt.
- **Rechnen** in einem Web Worker (`app/hint-worker.ts`, nur DOM-freie Regeln), höchstens 200 000 Knoten und 10 s; ein Worker
  je Frage, damit er sich abbrechen lässt. Hat man inzwischen weitergespielt, verfällt die Antwort. Der erste Zug der
  Antwort wird gemacht. In einer Sackgasse sagt der Hinweis, dass man zurückgehen muss.
- **Wo:** Knopf und Taste H im normalen Spiel. Nicht beim Probespielen (man soll selbst lösen), im Escape-Modus, in
  Escape-Räumen und bei Typen ohne Solver (`canHint` in `ui/views/play.ts`).
- **Rangliste:** `play.hinted` gilt für den ganzen Versuch, auch nach Rückgängig und Weiterspielen (`resume.hinted`). Er wird
  nicht an `submit-score` geschickt; wer sich eintragen könnte, wird vorher gefragt. „Neustart“ beginnt einen Versuch ohne
  Hinweis. Fortschritt, Bestwert und Tagesserie zählen wie sonst. Das ist eine Regel der App: Der Server sieht einer
  Zugfolge nicht an, woher sie kommt, ein fremder Solver bleibt also möglich.

### Gruppen, Favoriten und zuletzt gespielte Typen (M84)

- **Gruppen:** `core/puzzle-groups.ts` legt sechs Gruppen und ihre Reihenfolge fest, `PuzzleType.group` ist Pflicht. Ein
  Test prüft, dass keine Gruppe leer ist. Startseite und „Neu bauen“ zeigen Überschriften je Gruppe und dieselbe
  Chip-Reihe (`ui/components/type-groups.ts`); die Wahl gilt bis zum Neuladen.
- **Galerie:** Der Filter bekommt `group` (`#/gallery?group=logic`). Der Server kennt keine Gruppen: Die App schickt die
  Typen der Gruppe mit (`type=in.(…)`). Ein einzelner Typ hat Vorrang, seine Gruppe leitet die Ansicht ab.
- **Deine Typen:** `core/type-prefs.ts`, im `localStorage` unter `knobelkiste-types`, nicht synchronisiert. Als gespielt
  gilt ein Typ ab dem ersten Zug (nicht beim Probespiel im Editor und nicht in Escape-Räumen).

### Spielerklärung pro Typ (M85)

- **Inhalt:** `src/puzzles/<typ>/tutorial.ts` liefert ein winziges Rätsel und zwei bis drei Schritte mit Text. Ein Schritt
  endet nach `moves` Zügen, der letzte mit der Lösung. Typen ohne Solver geben `solution` an.
- **Ablauf:** `core/tutorial.ts` (rein) spielt auf einer echten Session mit `renderPlay`. „Zeig’s mir“ fragt den Solver
  nach dem nächsten Zug; aus einer Sackgasse beginnt es von vorn. Ein Test löst jede Erklärung in beiden Sprachen so und
  prüft, dass jeder Schritt vorkommt.
- **Anzeige:** `state.tutorial` steht anstelle der Spielansicht (`ui/views/tutorial.ts`), nie ist ein zweites Brett auf der
  Seite. Das Rätsel dahinter behält Züge und Zeit, der Timer pausiert, Tastenkürzel ruhen.
- **Von selbst** öffnet sie sich (`app/tutorial.ts`) nur, wenn der Typ auf diesem Gerät neu ist: nicht in `learned`
  (`core/type-prefs.ts`; jeder Zug und jede geöffnete Erklärung trägt den Typ ein) und kein Beispiel gelöst.

### Typen bei Bedarf laden (M86)
Zum Start gehören von einem Typ nur die Kurzangaben (`info.ts`: Name, Beschreibung, Gruppe, Symbol, Farbe). Regeln, Ansicht,
Editor, Erklärung und Beispiele sind eine eigene Datei je Typ (`puzzle-<typ>-….js`, 4–11 kB komprimiert).
- **Registrierung** (`puzzles/index.ts`): `typeInfos` für Listen, Badges und Filter, `typeLoader` mit einem `import()` je
  Typ, `registry` mit den schon geladenen Typen. Die App importiert sonst nichts aus den Typ-Ordnern; Ausnahme sind die
  Beispiel-Escape-Räume, die Beispiele von vier Typen benutzen.
- **Erst laden, dann prüfen:** Vor jedem `loadDocument`/`loadEscapeRoom` stehen `loadTypesOf`/`loadRoomTypes`
  (`app/type-loading.ts`). Beide schlagen nie fehl; `registry.get` wirft für einen bekannten, nicht geladenen Typ
  `DocumentError("type-not-loaded")`, und die Seite zeigt „ließ sich nicht laden“ mit „Neu laden“. So wird ein Ladefehler nie mit
  einem unbekannten Typ verwechselt.
- **Ohne Typ weiterarbeiten:** Die Bibliothek listet das Rätsel trotzdem (ohne Vorschau), nicht mehr benutzte Bilder werden dann
  nicht aufgeräumt, und beim Abgleich wartet ein Rätsel, dessen Bilder unbekannt sind.
- **Vorschauen** (`gallery-card.ts`) fragen beim Zeichnen mit `typeLoader.want`; bis der Typ da ist, steht dort sein Symbol.
- **Beispiele:** Startseite und Levellisten lesen `example-index.ts` (Titel, Zugzahl, Fortschritts-Schlüssel). Nach jeder
  Änderung an Beispielen `npm run examples`; `index.test.ts` schlägt fehl, wenn die Datei veraltet ist.
- **Aufteilung** (`vite.config.ts`): eine Datei je Typ, eine für alle Kurzangaben; Geteiltes verteilt Vite selbst.
- **Raumprüfung:** `rooms/check.ts` bekommt die Registry übergeben, sonst lüde der Escape-Raum-Teil alle Regeln mit.
- **Größe:** Das Hauptpaket schrumpft von 616 auf 181 kB (gzip 196 → 55 kB), das zweite Paket des Starts von 274 auf 115 kB
  (93 → 42 kB). Offline geht weiter alles, weil der Service Worker alle Dateien holt (siehe PWA).

### Autorenseiten (M87)
- **Adresse** `#/a/<profilId>`: Die Id bleibt gleich, wenn sich der Anzeigename ändert; alte Links gelten also weiter.
- **Daten:** dieselben Abfragen wie in der Galerie, zusätzlich mit `author_id=eq.…`; Ausgeblendetes fehlt wie dort, auch auf der
  eigenen Seite. Profile sind schon öffentlich lesbar, es gibt keine Migration. Rätsel, Ketten und Räume werden je Art
  seitenweise geladen (`app/authors.ts`, `ui/views/author.ts`).
- **Karten mit zwei Links:** Karten sind kein `<a>` mehr. Der Titel trägt den Link und deckt per `.card-link::after` die ganze
  Karte ab, der Name (`authorLink`) liegt als eigener Link darüber, mit 44 px hoher Tippfläche.
- **Zurück:** `state.fromAuthor` merkt sich, ob man von einer Autorenseite kam; „Zurück“ führt aus Rätsel, Kette und Raum
  dann dorthin statt in die Galerie (`backToList`). Die Seite bleibt geladen, bis man das Profil öffnet.

### Statistik und Abzeichen (M88)
- **Nichts davon wird gespeichert:** `core/stats.ts` rechnet Zahlen und Abzeichen aus Fortschritt, Tagen mit gelöstem Rätsel des
  Tages und gewonnenen Escape-Räumen. Keiner dieser Werte sinkt, also geht kein Abzeichen verloren. Damit das auch für
  neu gestartete Räume gilt, bleibt beim Sieg die Marke `room-won:<Inhaltsschlüssel>` im Meta-Store.
- **Typ und Stufe:** Ein Fortschrittseintrag kannte nur den Inhaltsschlüssel. Beim Lösen kommen jetzt `type` und `level` dazu
  (optional, nur auf dem Gerät, nicht synchronisiert). Für ältere und synchronisierte Einträge sucht `app/stats.ts` beides in
  den Beispielen (`level` im Beispiel-Index), den eigenen Rätseln und, nur angemeldet, in der Galerie. Was sich nicht
  zuordnen lässt, zählt bei „gelöst“ mit und steht als Hinweis unter der Liste.
- **Längste Serie:** `my_daily_days()` (`0020_daily_days.sql`) liefert angemeldeten Spielern ihre eigenen Tage. Fehlt die Funktion
  oder das Netz, zählen die Tage auf dem Gerät.
- **Neue Abzeichen:** `newBadges` vergleicht beim Lösen vorher und nachher; die Meldung steht im Gelöst-Fenster.

### Grundsätze
- **Optional:** Ohne Konfiguration in `src/backend.ts` läuft die App wie in Phase 1. Spielen, Bauen und Teilen per Link
  brauchen nie einen Account und nie das Backend.
- **Der öffentliche Anon-Key steckt im Client**, das ist bei Supabase so vorgesehen. Sicherheit kommt ausschließlich aus
  Row Level Security, Datenbankfunktionen und den Edge Functions. Der Service-Role-Key liegt nur in den Edge Functions.
- **Der Server vertraut dem Client nicht:** Veröffentlicht wird nur über die Edge Function `publish`. Sie führt denselben
  TypeScript-Code wie die App aus (Deno kann `.ts`-Importe und erasable Syntax direkt), also `loadDocument`, `validate`
  und den Solver. Deshalb müssen `logic.ts` und `solver.ts` DOM-frei bleiben. Rechenzeit-Limit beachten: Bei zu großen
  Suchräumen lehnt die Funktion ab, statt abzubrechen.
- **Veröffentlichte Rätsel sind unveränderlich** (nur Titel und Beschreibung lassen sich ändern). Likes, Bewertungen und Bestwerte
  beziehen sich damit immer auf genau diesen Inhalt. Der Inhaltsschlüssel (`progressKey`) ist eindeutig, sodass dasselbe
  Rätsel nicht doppelt veröffentlicht werden kann und lokaler Fortschritt automatisch passt.
- **Alles aus dem Backend ist untrusted** wie Links: Dokumente gehen durch `loadDocument`, Texte werden nie als HTML gerendert.
- **Kein Caching im Service Worker** für Backend-Anfragen; offline zeigen Community-Seiten einen Hinweis.

### Datenmodell (Entwurf)

| Tabelle | Inhalt | Schreiben durch |
|---|---|---|
| `profiles` | `id` (= Auth-User), `username` (eindeutig), `is_moderator`, `banned`, `created_at` | Nutzer (nur `username`) |
| `puzzles` | `id`, `author_id`, `type`, `type_version`, `doc` (jsonb), `content_key` (eindeutig), `title`, `description`, `min_moves`, `difficulty`, `hardness`, `hidden`, `like_count`, `play_count`, `rating_sum`, `rating_count`, `report_count`, `published_at` | Edge Function `publish`; Autor nur Titel/Beschreibung/Löschen |
| `likes` | `user_id`, `puzzle_id` (Primärschlüssel aus beiden) | angemeldete Nutzer, nicht für eigene Rätsel |
| `ratings` | `user_id`, `puzzle_id`, `value` 1–5 | angemeldete Nutzer, nicht für eigene Rätsel |
| `chains` | `id`, `author_id`, `title`, `description`, `steps` (jsonb), `outro`, `hidden`, `play_count`, `report_count`, `published_at` | Funktion `publish_chain`; Autor nur Titel/Beschreibung/Löschen |
| `scores` | `puzzle_id`, `user_id` (Primärschlüssel aus beiden), `moves` (null bei Rangliste nach Zeit), `time_ms`, `achieved_at` | Edge Function `submit-score` über `submit_score`, nur bessere Ergebnisse |
| `daily` | `day` (Primärschlüssel), `puzzle_id` (null nach Zurückziehen), `planned_by` (null = automatisch), `created_at` | `daily_puzzle()` beim ersten Aufruf des Tages, Moderatoren über `mod_plan_daily` |
| `daily_scores` | `day`, `user_id` (Primärschlüssel aus beiden), `puzzle_id`, `moves`, `time_ms`, `achieved_at` | Edge Function `submit-score` über `submit_daily`, nur die erste Lösung des Tages |
| `reports` | `id`, `puzzle_id` oder `chain_id`, `reporter_id`, `reason`, `comment`, `resolved`, `created_at` | angemeldete Nutzer, eine Meldung pro Rätsel bzw. Kette |
| `sync_state` | `user_id` (Primärschlüssel), `rev` (letzte Änderungsnummer des Kontos) | `sync_push` |
| `sync_puzzles` | `user_id`, `id` (Primärschlüssel aus beiden), `doc` (null wenn gelöscht), `updated_at` (vom Gerät), `deleted`, `rev`, `changed_at` | `sync_push`, nur neuere Stände; lesen nur der Nutzer selbst |
| `sync_progress` | `user_id`, `key` (Primärschlüssel aus beiden), `solved`, `best_moves`, `best_time_ms`, `rev`, `changed_at` | `sync_push`, nur bessere Werte; lesen nur der Nutzer selbst |
| `sync_rooms` (M48) | wie `sync_puzzles`, Dokument bis 512 KB | `sync_push`, nur neuere Stände; lesen nur der Nutzer selbst |
| `sync_room_saves` (M48) | `user_id`, `key` (Primärschlüssel aus beiden), `save` (bis 16 KB), `rev`, `changed_at` | `sync_push`, der zuletzt gesendete Stand (die Geräte führen zusammen); lesen nur der Nutzer selbst |

Zähler (`like_count`, `rating_*`, `report_count`) pflegen Trigger, sodass die Galerie ohne Aggregation sortieren kann.
Der Spielzähler wird über eine Datenbankfunktion (`register_play`) erhöht, die auch anonym aufrufbar ist.
Ab einer Meldungsschwelle setzt ein Trigger `hidden = true`.

### Neue Routen

| Hash | View |
|---|---|
| `#/gallery?type=…&level=…&lang=…&sort=…` | Galerie mit Filtern (Typ, Stufe, Sprache) und Sortierung |
| `#/g/<id>` | veröffentlichtes Rätsel spielen (kurzer Teilen-Link) |
| `#/account` | Anmelden/Registrieren bzw. Kontoseite mit „Meine Veröffentlichungen“ |
| `#/moderation` | Moderationsansicht (nur Moderatoren) |
| `#/gallery?view=chains&sort=…` | Galerie der Ketten (M24) |
| `#/c/<id>` | Kette: Übersicht mit Schritten, Abschluss |
| `#/c/<id>/<n>` | Schritt n einer Kette spielen |
| `#/room/<id>` | Escape-Raum spielen: Beispiel (M44) oder eigener (M45) |
| `#/room-edit/<id>` | Escape-Raum-Editor (M45, neu aufgebaut in M50) |
| `#/r/<id>` | veröffentlichter Escape-Raum (M46) |
| `#/e/<code>` | Escape-Raum aus einem Link (M46) |
| `#/j/<Code>` | einer Runde beitreten oder weiterspielen (M47) |
| `#/chain/new` | Ketten-Editor (angemeldet) |
| `#/daily` | das heutige Rätsel des Tages mit Tagesrangliste (M26) |
| `…?mode=full` | an `#/p/…`, `#/g/…`, `#/c/…`, `#/play/…` und `#/daily`: im Vollbild (M41); neue Teilen-Links tragen es |
| `…?mode=escape` | an `#/p/…`, `#/g/…`, `#/play/…` und `#/daily` (nicht an Ketten): Escape-Modus (M42); Teilen-Links eines Rätsels mit Ergebnis tragen es |

### Rechtliches
Vor dem Livegang mit Backend: Datenschutzerklärung (Hosting, Supabase mit AV-Vertrag, Mailanbieter, gespeicherte Daten,
Löschung), Kontolöschung in der App und ein vollständiges Impressum. Den Text der Datenschutzerklärung muss der Betreiber
selbst verantworten.
