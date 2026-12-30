import type { PuzzleDocument, PuzzleLang } from "../core/types.ts";
import { flowExamples } from "../puzzles/flow/examples.ts";
import { sokobanExamples } from "../puzzles/sokoban/examples.ts";
import { itemRect } from "./compose.ts";
import type { Composition, PlacedItem } from "./compose.ts";
import type { Condition, Effect, EscapeRoomDocument, Need, Rect, Spot } from "./logic.ts";

// The second example escape room (M60): shows what the room builder can do – pictures built from parts whose things
// change, light, an inventory, and locks for directions and colors. Written once per language like the first one.
//
// The way through: painting (arrows) → chest (directions) → fuse → lamp (light on) → bookshelf (puzzle, colors) →
// showcase (colors) → key → door → cellar: chest (puzzle) → crowbar → barrel; clock (time) → safe → card → way out.

type Texts = {
  title: string;
  intro: string;
  victory: string;
  flags: Record<"painting" | "chest" | "power" | "showcase" | "key" | "door" | "box" | "barrel" | "safe", string>;
  things: Record<"fuse" | "key" | "crowbar" | "card", [name: string, text: string]>;
  salon: { name: string; text: string; hints: string[] };
  cellar: { name: string; text: string; hints: string[] };
  spots: Record<"painting" | "chest" | "lamp" | "shelf" | "clock" | "showcase" | "door" | "window" | "back" | "box" | "safe" | "barrel" | "exit", string>;
  needs: Record<"lamp" | "door" | "barrel" | "exit", string>;
  puzzles: Record<"cables" | "boxes", string>;
  colors: string; // result of the first puzzle: the colors for the showcase
  locks: Record<"chest" | "showcase" | "safe", [name: string, prompt: string]>;
  views: Record<"painting" | "chest" | "power" | "dark" | "clock" | "window" | "showcase" | "key" | "door" | "crowbar" | "barrel" | "blocked" | "safe", [name: string, text: string]>;
};

const TEXTS: Record<PuzzleLang, Texts> = {
  de: {
    title: "Die Villa des Erfinders",
    intro: "Ein Gewitter hat dich in die leere Villa eines Erfinders getrieben. Mit einem Knall geht das Licht aus, und die Haustür ist verriegelt. Es gibt nur noch einen Weg: durch den Keller.",
    victory: "Die Karte piept, die Tür schwingt auf. Draußen hat der Regen aufgehört – du bist frei!",
    flags: { painting: "Gemälde verschoben", chest: "Truhe offen", power: "Licht an", showcase: "Vitrine offen", key: "Schlüssel genommen", door: "Tür offen", box: "Werkzeugkiste offen", barrel: "Fass weg", safe: "Tresor offen" },
    things: {
      fuse: ["Sicherung", "Eine Sicherung aus Porzellan. Sie passt bestimmt irgendwo hinein, wo Strom fehlt."],
      key: ["Alter Schlüssel", "Schwer und verschnörkelt. Auf dem Anhänger steht „Keller“."],
      crowbar: ["Brecheisen", "Damit bekommt man auch Schweres von der Stelle."],
      card: ["Schlüsselkarte", "Eine weiße Karte mit Magnetstreifen. Erstaunlich modern für dieses Haus."],
    },
    salon: {
      name: "Salon",
      text: "Nur eine Kerze brennt noch. Auf dem Rahmen des Gemäldes sind frische Fingerabdrücke.",
      hints: [
        "Schau hinter das Gemälde. Die Pfeile dort öffnen die Truhe.",
        "In der Truhe liegt eine Sicherung. Wähl sie im Inventar aus und tippe dann auf die Lampe.",
        "Im Hellen ist am Bücherregal ein Rätsel zu erkennen. Es verrät die Farben für die Vitrine.",
        "Der Schlüssel aus der Vitrine gehört zur Tür.",
      ],
    },
    cellar: {
      name: "Keller",
      text: "Rotes Notlicht. Ein Tresor brummt leise, und vor dem Ausgang steht ein schweres Fass.",
      hints: [
        "Der Tresor will eine Uhrzeit. Welche Uhr im Haus ist stehen geblieben?",
        "Auf der Werkzeugkiste ist ein Kistenrätsel. Darin liegt etwas, womit sich das Fass bewegen lässt.",
        "Die Karte aus dem Tresor öffnet den Ausgang.",
      ],
    },
    spots: { painting: "Gemälde", chest: "Truhe", lamp: "Lampe", shelf: "Bücherregal", clock: "Standuhr", showcase: "Vitrine", door: "Tür zum Keller", window: "Fenster", back: "Zurück in den Salon", box: "Werkzeugkiste", safe: "Tresor", barrel: "Fass", exit: "Ausgang" },
    needs: {
      lamp: "Die Lampe bleibt dunkel. In ihrer Fassung fehlt die Sicherung.",
      door: "Abgeschlossen. Hier braucht es einen Schlüssel.",
      barrel: "Das Fass ist viel zu schwer zum Schieben. Mit einem Hebel vielleicht?",
      exit: "Neben der Tür blinkt ein Kartenleser.",
    },
    puzzles: { cables: "Bunte Fäden", boxes: "Kistenrätsel" },
    colors: "Blau, Gelb, Rot, Grün",
    locks: { chest: ["Truhe", "Vier Richtungen"], showcase: ["Vitrine", "Vier Farben"], safe: ["Tresor", "Wann blieb die Zeit stehen? (Stunde:Minute)"] },
    views: {
      painting: ["Hinter dem Gemälde", "Du schiebst das Gemälde zur Seite. In die Wand sind vier Pfeile geritzt: ↑ → → ↓"],
      chest: ["Truhe offen", "Der Deckel klappt auf. Auf einem Samtkissen liegt eine Sicherung."],
      power: ["Licht an", "Es knistert, dann wird es hell. Jetzt siehst du auch, was im Bücherregal steht."],
      dark: ["Zu dunkel", "Zwischen den Büchern ist etwas eingebaut, aber bei Kerzenlicht erkennst du nichts."],
      clock: ["Standuhr", "Das Pendel hängt still. Die Zeiger stehen auf 4:00."],
      window: ["Fenster", "Schwarze Nacht. Ein Blitz – und für einen Augenblick siehst du den Garten."],
      showcase: ["Vitrine offen", "Das Glas gleitet zur Seite. Auf dem mittleren Brett liegt ein Schlüssel."],
      key: ["Schlüssel", "Du nimmst den alten Schlüssel an dich."],
      door: ["Tür offen", "Das Schloss knirscht, dann ist die Tür offen. Eine Treppe führt hinunter."],
      crowbar: ["Brecheisen", "Die Kiste springt auf. Obenauf liegt ein Brecheisen."],
      barrel: ["Ausgang frei", "Du setzt das Brecheisen an, und das Fass rollt polternd davon."],
      blocked: ["Ausgang versperrt", "Das Fass steht direkt vor der Tür. So kommst du nicht vorbei."],
      safe: ["Tresor offen", "Klick! Im Tresor liegt eine Schlüsselkarte. Gleichzeitig springt das normale Licht an."],
    },
  },
  en: {
    title: "The Inventor’s Villa",
    intro: "A thunderstorm has driven you into an inventor’s empty villa. With a bang the lights go out, and the front door is bolted. Only one way is left: through the cellar.",
    victory: "The card beeps, the door swings open. Outside the rain has stopped – you are free!",
    flags: { painting: "Painting moved", chest: "Chest open", power: "Light on", showcase: "Showcase open", key: "Key taken", door: "Door open", box: "Toolbox open", barrel: "Barrel gone", safe: "Safe open" },
    things: {
      fuse: ["Fuse", "A porcelain fuse. It surely fits somewhere that has no power."],
      key: ["Old key", "Heavy and ornate. The tag says “Cellar”."],
      crowbar: ["Crowbar", "It gets even heavy things moving."],
      card: ["Key card", "A white card with a magnetic stripe. Surprisingly modern for this house."],
    },
    salon: {
      name: "Drawing room",
      text: "Only a candle is still burning. There are fresh fingerprints on the frame of the painting.",
      hints: [
        "Look behind the painting. The arrows there open the chest.",
        "There is a fuse in the chest. Choose it in the inventory, then tap the lamp.",
        "With the light on you can see a puzzle in the bookshelf. It gives away the colors for the showcase.",
        "The key from the showcase belongs to the door.",
      ],
    },
    cellar: {
      name: "Cellar",
      text: "Red emergency light. A safe hums quietly, and a heavy barrel stands in front of the way out.",
      hints: [
        "The safe wants a time. Which clock in the house has stopped?",
        "There is a box puzzle on the toolbox. Inside is something that can move the barrel.",
        "The card from the safe opens the way out.",
      ],
    },
    spots: { painting: "Painting", chest: "Chest", lamp: "Lamp", shelf: "Bookshelf", clock: "Grandfather clock", showcase: "Showcase", door: "Door to the cellar", window: "Window", back: "Back to the drawing room", box: "Toolbox", safe: "Safe", barrel: "Barrel", exit: "Way out" },
    needs: {
      lamp: "The lamp stays dark. The fuse is missing from its socket.",
      door: "Locked. This needs a key.",
      barrel: "The barrel is far too heavy to push. Maybe with a lever?",
      exit: "A card reader blinks next to the door.",
    },
    puzzles: { cables: "Colored threads", boxes: "Box puzzle" },
    colors: "Blue, yellow, red, green",
    locks: { chest: ["Chest", "Four directions"], showcase: ["Showcase", "Four colors"], safe: ["Safe", "When did time stop? (hour:minute)"] },
    views: {
      painting: ["Behind the painting", "You push the painting aside. Four arrows are carved into the wall: ↑ → → ↓"],
      chest: ["Chest open", "The lid swings up. A fuse lies on a velvet cushion."],
      power: ["Light on", "A crackle, then it gets bright. Now you can also see what is in the bookshelf."],
      dark: ["Too dark", "Something is built in between the books, but by candlelight you cannot make it out."],
      clock: ["Grandfather clock", "The pendulum hangs still. The hands show 4:00."],
      window: ["Window", "Pitch-black night. A flash of lightning – and for a moment you see the garden."],
      showcase: ["Showcase open", "The glass slides aside. A key lies on the middle shelf."],
      key: ["Key", "You take the old key."],
      door: ["Door open", "The lock grinds, then the door is open. Stairs lead down."],
      crowbar: ["Crowbar", "The box pops open. A crowbar lies on top."],
      barrel: ["Way out clear", "You apply the crowbar, and the barrel rumbles away."],
      blocked: ["Way out blocked", "The barrel stands right in front of the door. There is no way past."],
      safe: ["Safe open", "Click! A key card lies in the safe. At the same moment the normal light comes on."],
    },
  },
};

const changes = (...list: [flag: string, state: string][]) => ({ changes: list.map(([flag, state]) => ({ flag, state })) });

const SALON = {
  rug: { part: "rug", x: 46, color: "blue" },
  door: { part: "door", x: 8, color: "walnut", ...changes(["door", "open"]) },
  shelf: { part: "bookshelf", x: 25.5, color: "walnut" },
  painting: { part: "painting", x: 45, color: "gold", ...changes(["painting", "aside"]) },
  lamp: { part: "lamp", x: 60, color: "gold", state: "off", ...changes(["power", "normal"]) },
  chest: { part: "chest", x: 45, color: "wood", ...changes(["chest", "open"]) },
  showcase: { part: "showcase", x: 64, color: "wood", ...changes(["showcase", "open"], ["key", "empty"]) },
  clock: { part: "clock", x: 77, color: "walnut" },
  window: { part: "window", x: 90.5, color: "cream", state: "night" },
} satisfies Record<string, PlacedItem>;

const CELLAR = {
  door: { part: "door", x: 9, color: "walnut", state: "open" },
  shelf: { part: "bookshelf", x: 27, color: "wood" },
  box: { part: "chest", x: 44, color: "red", ...changes(["box", "open"]) },
  lamp: { part: "lamp", x: 50, color: "black", state: "off", ...changes(["safe", "normal"]) },
  safe: { part: "safe", x: 60, color: "slate", ...changes(["safe", "open"]) },
  exit: { part: "door", x: 82, color: "green" },
  barrel: { part: "barrel", x: 82, color: "wood", ...changes(["barrel", "gone"]) },
} satisfies Record<string, PlacedItem>;

const tenth = (n: number) => Math.round(n * 10) / 10;

/** The tap area on an item, inside the picture. */
function on(item: PlacedItem): Rect {
  const r = itemRect(item)!;
  const x = Math.max(0, r.x);
  const y = Math.max(0, r.y);
  return { x: tenth(x), y: tenth(y), w: tenth(Math.min(r.w, 100 - x)), h: tenth(Math.min(r.h, 100 - y)) };
}

function embedded(doc: PuzzleDocument, title: string, result?: string): PuzzleDocument {
  const copy = structuredClone(doc);
  copy.meta.title = title;
  if (result) copy.meta.result = result;
  return copy;
}

const isOn = (flag: string): Condition => ({ flag, on: true });
const isOff = (flag: string): Condition => ({ flag, on: false });
const flag = (id: string): Effect => ({ do: "flag", flag: id });
const view = (id: string): Effect => ({ do: "view", view: id });

export function villa(lang: PuzzleLang): EscapeRoomDocument {
  const x = TEXTS[lang];
  const spot = (id: string, label: keyof Texts["spots"], item: PlacedItem, when: Condition[], action: Effect[], needs?: Need): Spot => ({ id, label: x.spots[label], rect: on(item), when, action, ...(needs ? { needs } : {}) });
  const salon: Composition = {
    wall: { part: "panels", color: "teal" },
    floor: { part: "boards", color: "walnut" },
    ceiling: { part: "beams", color: "walnut" },
    items: Object.values(SALON),
  };
  const cellar: Composition = {
    wall: { part: "bricks", color: "stone" },
    floor: { part: "flagstones", color: "stone" },
    ceiling: { part: "beams", color: "wood" },
    items: Object.values(CELLAR),
  };
  return {
    format: 1,
    kind: "escape-room",
    version: 5,
    meta: { title: x.title, createdAt: "2026-12-30T00:00:00.000Z", lang, verified: true },
    data: {
      start: "salon",
      intro: x.intro,
      victory: x.victory,
      flags: Object.entries(x.flags).map(([id, name]) => ({ id, name })),
      things: [
        { id: "fuse", name: x.things.fuse[0], icon: "fuse", have: "chest", used: "power", text: x.things.fuse[1] },
        { id: "key", name: x.things.key[0], icon: "key", have: "key", used: "door", text: x.things.key[1] },
        { id: "crowbar", name: x.things.crowbar[0], icon: "crowbar", have: "box", used: "barrel", text: x.things.crowbar[1] },
        { id: "card", name: x.things.card[0], icon: "card", have: "safe", text: x.things.card[1] },
      ],
      scenes: [
        {
          id: "salon",
          name: x.salon.name,
          image: { compose: salon },
          light: { state: "candle", ...changes(["power", "normal"]) },
          text: x.salon.text,
          hints: x.salon.hints,
          spots: [
            spot("painting", "painting", SALON.painting, [], [flag("painting"), view("painting")]),
            spot("chest", "chest", SALON.chest, [], [{ do: "lock", lock: "chest" }]),
            spot("lamp", "lamp", SALON.lamp, [isOff("power")], [flag("power"), view("power")], { thing: "fuse", text: x.needs.lamp }),
            spot("shelf-dark", "shelf", SALON.shelf, [isOff("power")], [view("dark")]),
            spot("shelf", "shelf", SALON.shelf, [isOn("power")], [{ do: "puzzle", puzzle: "cables" }]),
            spot("showcase", "showcase", SALON.showcase, [isOff("showcase")], [{ do: "lock", lock: "showcase" }]),
            spot("key", "showcase", SALON.showcase, [isOn("showcase"), isOff("key")], [flag("key"), view("key")]),
            spot("clock", "clock", SALON.clock, [], [view("clock")]),
            spot("window", "window", SALON.window, [], [view("window")]),
            spot("door-locked", "door", SALON.door, [isOff("door")], [flag("door"), view("door")], { thing: "key", text: x.needs.door }),
            spot("door", "door", SALON.door, [isOn("door")], [{ do: "go", scene: "cellar" }]),
          ],
        },
        {
          id: "cellar",
          name: x.cellar.name,
          image: { compose: cellar },
          light: { state: "emergency", ...changes(["safe", "normal"]) },
          text: x.cellar.text,
          hints: x.cellar.hints,
          spots: [
            spot("back", "back", CELLAR.door, [], [{ do: "go", scene: "salon" }]),
            spot("box", "box", CELLAR.box, [], [{ do: "puzzle", puzzle: "boxes" }]),
            spot("safe", "safe", CELLAR.safe, [], [{ do: "lock", lock: "safe" }]),
            spot("blocked", "exit", CELLAR.exit, [isOff("barrel")], [view("blocked")]),
            spot("barrel", "barrel", CELLAR.barrel, [isOff("barrel")], [flag("barrel"), view("barrel")], { thing: "crowbar", text: x.needs.barrel }),
            spot("exit", "exit", CELLAR.exit, [isOn("barrel")], [{ do: "win" }], { thing: "card", text: x.needs.exit }),
          ],
        },
      ],
      puzzles: [
        { id: "cables", name: x.puzzles.cables, doc: embedded(flowExamples[0]!.doc, x.puzzles.cables, x.colors), onSolve: [] },
        { id: "boxes", name: x.puzzles.boxes, doc: embedded(sokobanExamples[0]!.doc, x.puzzles.boxes), onSolve: [flag("box"), view("crowbar")] },
      ],
      locks: [
        { id: "chest", name: x.locks.chest[0], prompt: x.locks.chest[1], kind: "directions", code: "URRD", onOpen: [flag("chest"), view("chest")] },
        { id: "showcase", name: x.locks.showcase[0], prompt: x.locks.showcase[1], kind: "colors", code: "BYRG", onOpen: [flag("showcase"), view("showcase")] },
        { id: "safe", name: x.locks.safe[0], prompt: x.locks.safe[1], code: "4:00", onOpen: [flag("safe"), view("safe")] },
      ],
      views: Object.entries(x.views).map(([id, [name, text]]) => ({ id, name, text })),
    },
  };
}
