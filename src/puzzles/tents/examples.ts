import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { TentsData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize): exactly one solution each; solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, rows: string[], across: number[], down: number[]) {
  const doc: PuzzleDocument<TentsData> = {
    format: 1,
    type: "tents",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows, across, down },
  };
  return { id, doc, title };
}

export const tentsExamples = [
  example("tents-1", { de: "Kleiner Zeltplatz", en: "Small Campsite" }, ["T..T.", ".....", "T.T..", "....T", "....."], [2, 0, 2, 0, 1], [0, 2, 0, 1, 2]),
  example("tents-2", { de: "Am Waldrand", en: "At the Forest’s Edge" }, [
    "..T.T...", //
    ".......T",
    "T.TT....",
    ".......T",
    ".....TT.",
    "....T...",
    "........",
    "T....TT.",
  ], [3, 1, 1, 3, 1, 1, 1, 2], [1, 2, 1, 2, 0, 3, 0, 4]),
  example("tents-3", { de: "Lichtung", en: "Clearing" }, [
    "..T....T", //
    "...T....",
    "....T.TT",
    ".TT.....",
    "T.......",
    ".....T..",
    "......T.",
    ".T..T...",
  ], [2, 1, 3, 1, 2, 1, 1, 2], [2, 2, 1, 2, 1, 2, 1, 2]),
  example("tents-4", { de: "Zeltlager", en: "Tent Camp" }, [
    "..T..TT...", //
    "...T.T..TT",
    ".T........",
    ".......T..",
    "..T.....T.",
    "..........",
    "..T.TT..T.",
    "..T...T.T.",
    ".T........",
    ".......T..",
  ], [4, 0, 4, 0, 3, 1, 2, 2, 3, 1], [2, 3, 1, 1, 2, 2, 1, 3, 2, 3]),
];
