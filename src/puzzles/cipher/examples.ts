import type { PuzzleDocument, PuzzleLang } from "../../core/types.ts";
import { shiftedKey } from "./logic.ts";
import type { CipherData } from "./logic.ts";

// Texts written for the app, one set per language. The keys were drawn with edit.ts (randomKey).

function example(id: string, lang: PuzzleLang, title: string, data: CipherData) {
  const doc: PuzzleDocument<CipherData> = {
    format: 1,
    type: "cipher",
    typeVersion: 1,
    meta: { title, createdAt: "2026-12-30T00:00:00.000Z", verified: true, lang },
    data,
  };
  return { id, doc, lang };
}

const KEYS = ["QKXWUMZTRGSNYBVJPDCLIEOHFA", "HWOFXLSUKZYQVPCJTGBIEANRMD", "NVGTJRYAWOXHZKLSMQFPDCUIEB"] as const;

export const cipherExamples = [
  example("cipher-1", "de", "Cäsars Brief", {
    text: "Triff mich heute um Mitternacht an der alten Mühle. Komm allein und bring die Karte mit!",
    kind: "shift",
    key: shiftedKey(3),
    given: "",
  }),
  example("cipher-2", "de", "Rezept der Großmutter", {
    text: "Man nehme drei Eier, etwas Mehl und eine Prise Salz. Dann rührt man den Teig, bis er weich ist, und backt ihn eine Stunde lang. Das Geheimnis aber ist die Zitrone.",
    kind: "letters",
    key: KEYS[0],
    given: "NR",
  }),
  example("cipher-3", "de", "Zeichen an der Wand", {
    text: "Der Schatz liegt unter dem dritten Stein neben der Treppe. Grabt nur bei Nacht und erzählt niemandem davon.",
    kind: "signs",
    key: KEYS[1],
    given: "DE",
  }),
  example("cipher-4", "de", "Kurz und knifflig", {
    text: "Wer zu viel über die Lösung grübelt, vergisst oft das Rätsel.",
    kind: "letters",
    key: KEYS[2],
    given: "",
  }),
  example("cipher-en-1", "en", "Caesar’s Letter", {
    text: "Meet me at midnight by the old mill. Come alone and bring the map with you!",
    kind: "shift",
    key: shiftedKey(3),
    given: "",
  }),
  example("cipher-en-2", "en", "Grandmother’s Recipe", {
    text: "Take three eggs, a little flour and a pinch of salt. Then stir the dough until it is smooth and bake it for an hour. The secret, however, is the lemon.",
    kind: "letters",
    key: KEYS[0],
    given: "NR",
  }),
  example("cipher-en-3", "en", "Signs on the Wall", {
    text: "The treasure lies under the third stone next to the stairs. Dig only at night and do not tell anyone about it.",
    kind: "signs",
    key: KEYS[1],
    given: "ET",
  }),
  example("cipher-en-4", "en", "Short and Tricky", {
    text: "Whoever thinks too long about the answer often forgets the question.",
    kind: "letters",
    key: KEYS[2],
    given: "",
  }),
];
