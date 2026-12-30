import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { MinesData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize): all solvable without guessing; solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, rows: string[], start: number) {
  const doc: PuzzleDocument<MinesData> = {
    format: 1,
    type: "mines",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows, start },
  };
  return { id, doc, title };
}

export const minesExamples = [
  example("mines-1", { de: "Erste Schritte", en: "First Steps" }, ["..*.**", "...*..", ".*....", "......", "*.....", "...*.."], 21),
  example("mines-2", { de: "Im Gelände", en: "In the Field" }, [
    ".*.*.*..", //
    "....*...",
    "....*...",
    ".*.....*",
    "*.......",
    ".......*",
    "*..*...*",
    "......*.",
  ], 36),
  example("mines-3", { de: "Genau hinsehen", en: "Look Closely" }, [
    ".....*....", //
    ".*.*....*.",
    ".**.......",
    "..*.....*.",
    ".*........",
    ".*........",
    "*..*......",
    "...*.*....",
    ".....**...",
    "*...*..**.",
  ], 55),
  example("mines-4", { de: "Das große Feld", en: "The Big Field" }, [
    "...*........", //
    "*.....*.*.*.",
    "........*...",
    ".*..**......",
    "..*..*...***",
    "..........**",
    "....*....**.",
    "...*....*..*",
    "............",
    ".*.....**...",
    "........***.",
    "..*........*",
  ], 78),
];
