import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import { rate } from "./logic.ts";
import type { Kind, MastermindData } from "./logic.ts";

// Own puzzles. The code is only used here to rate the tries; the documents hold no code, like every shared puzzle.

function example(id: string, title: ExampleTitle, kind: Kind, signs: number, repeats: boolean, code: string, tries: readonly string[]) {
  const doc: PuzzleDocument<MastermindData> = {
    format: 1,
    type: "mastermind",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2027-01-01T00:00:00.000Z", verified: true },
    data: { kind, signs, length: code.length, repeats, tries: tries.map((t) => ({ code: t, ...rate(code, t) })) },
  };
  return { id, doc, title };
}

export const mastermindExamples = [
  example("mastermind-1", { de: "Das Fahrradschloss", en: "The Bike Lock" }, "digits", 6, false, "231", ["165", "126", "412"]),
  example("mastermind-2", { de: "Bunte Knöpfe", en: "Colorful Buttons" }, "colors", 6, true, "RGBG", ["RYRR", "PBYR", "RGPG", "RPPG"]),
  example("mastermind-3", { de: "Der Aktenkoffer", en: "The Briefcase" }, "letters", 8, false, "FBDH", ["DCHA", "HFEA", "DBCG", "AGCE"]),
  example("mastermind-4", { de: "Der Tresor", en: "The Safe" }, "digits", 10, false, "74892", ["18472", "12780", "09421", "90687", "46802"]),
];
