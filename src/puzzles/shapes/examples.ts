import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import { fromCut, validate } from "./logic.ts";
import type { ShapesData } from "./logic.ts";

// Own figures. Written down with their cut, which validate drops, as in every shared puzzle.

function example(id: string, title: ExampleTitle, flip: boolean, cut: readonly string[]) {
  const doc: PuzzleDocument<ShapesData> = {
    format: 1,
    type: "shapes",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2027-01-01T00:00:00.000Z", verified: true },
    data: validate(fromCut(cut, flip)),
  };
  return { id, doc, title };
}

export const shapesExamples = [
  example("shapes-1", { de: "Quadrat", en: "Square" }, false, [
    "AAAB", //
    "ACBB",
    "CCDB",
    "CDDD",
  ]),
  example("shapes-2", { de: "Haus", en: "House" }, true, [
    "..A..", //
    ".AAB.",
    "AACBB",
    "DCCCB",
    "DDECF",
    "DEEFF",
  ]),
  example("shapes-3", { de: "Herz", en: "Heart" }, true, [
    ".AA.BC.", //
    "DDABBCC",
    "DDAEBBC",
    "DFFEEBC",
    ".FFGEE.",
    "..GGG..",
    "...G...",
  ]),
  example("shapes-4", { de: "Zwölf Fünflinge", en: "Twelve Pentominoes" }, true, [
    "AAAAACBBBB", //
    "GGGLCCBIFF",
    "GJLLLCIIIF",
    "GJJLHCIKFF",
    "EEJJHDDKKK",
    "EEEHHHDDDK",
  ]),
];
