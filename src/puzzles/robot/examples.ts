import type { Dir } from "../../core/grid.ts";
import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { RobotData, Slots } from "./logic.ts";

// Own boards: a plain walk first, then ever more reasons to use functions. minMoves (commands and the start) is checked
// by solver.test.ts.

function example(id: string, title: ExampleTitle, minMoves: number, rows: readonly string[], dir: Dir, slots: Slots) {
  const width = rows[0]!.length;
  const all = rows.join("");
  const start = all.indexOf("S");
  const doc: PuzzleDocument<RobotData> = {
    format: 1,
    type: "robot",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-31T00:00:00.000Z", verified: true, minMoves },
    data: { width, height: rows.length, cells: all.replace("S", "."), start: { x: start % width, y: Math.floor(start / width), dir }, slots },
  };
  return { id, doc, title };
}

export const robotExamples = [
  example("robot-1", { de: "Einmal um die Ecke", en: "Around the Corner" }, 7, [
    "..G.", //
    ".#..",
    ".##.",
    "S...",
  ], "N", [8, 0, 0]),
  example("robot-2", { de: "Treppauf", en: "Up the Stairs" }, 7, [
    "#####G", //
    "####..",
    "###..#",
    "##..##",
    "#..###",
    "S.####",
  ], "E", [4, 5, 0]),
  example("robot-3", { de: "Rundgang", en: "Round Trip" }, 8, [
    "G...G", //
    ".###.",
    ".###.",
    ".###.",
    "S...G",
  ], "N", [3, 6, 0]),
  example("robot-4", { de: "Der Kamm", en: "The Comb" }, 10, [
    "G#G#G#G", //
    ".#.#.#.",
    "S......",
  ], "E", [1, 5, 3]),
];
