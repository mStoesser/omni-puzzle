import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { KakuroData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize); solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, data: KakuroData) {
  const doc: PuzzleDocument<KakuroData> = {
    format: 1,
    type: "kakuro",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data,
  };
  return { id, doc, title };
}

export const kakuroExamples = [
  example("kakuro-1", { de: "Erste Summen", en: "First Sums" }, {
    rows: [
      "#####",
      "###..",
      "##...",
      "#...#",
      "#..##",
    ],
    across: [5, 14, 24, 9],
    down: [20, 5, 10, 17],
  }),
  example("kakuro-2", { de: "Kleines Kreuz", en: "Little Cross" }, {
    rows: [
      "######",
      "###...",
      "###...",
      "#.....",
      "#...##",
      "#...##",
    ],
    across: [20, 13, 22, 24, 6],
    down: [33, 7, 19, 16, 10],
  }),
  example("kakuro-3", { de: "Quersumme", en: "Cross Sum" }, {
    rows: [
      "#######",
      "#..####",
      "#..####",
      "#......",
      "#......",
      "#####..",
      "#####..",
    ],
    across: [3, 9, 34, 26, 9, 4],
    down: [16, 26, 3, 4, 24, 12],
  }),
  example("kakuro-4", { de: "Zahlenkreuz", en: "Number Crossing" }, {
    rows: [
      "#########",
      "#..#...##",
      "#..#....#",
      "##...#...",
      "###......",
      "#......##",
      "#...#...#",
      "##....#..",
      "###...#..",
    ],
    across: [10, 6, 9, 21, 11, 10, 35, 26, 19, 11, 15, 17, 7, 6],
    down: [16, 11, 28, 11, 26, 6, 36, 3, 17, 3, 12, 19, 4, 11],
  }),
];
