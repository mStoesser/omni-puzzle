import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { FlowData } from "./logic.ts";

// Original puzzles, generated with the solver: random boards (randomBoard) with exactly one solution, in flow-4 with
// one path replaced by walls. minMoves is the number of colors; both are checked by examples.test.ts.

function example(id: string, title: ExampleTitle, minMoves: number, rows: string[]) {
  const doc: PuzzleDocument<FlowData> = {
    format: 1,
    type: "flow",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true, minMoves },
    data: { rows },
  };
  return { id, doc, title };
}

export const flowExamples = [
  example("flow-1", { de: "Vier Fäden", en: "Four Threads" }, 4, [
    "d.c..", //
    "..b..",
    "....a",
    "d..ab",
    "c....",
  ]),
  example("flow-2", { de: "Umwege", en: "Detours" }, 5, [
    "ab....", //
    ".a..d.",
    "....c.",
    "e.....",
    ".ed..b",
    ".....c",
  ]),
  example("flow-3", { de: "Kabelsalat", en: "Cable Clutter" }, 6, [
    "..d...e", //
    "..e...f",
    ".....cb",
    "dc.....",
    "a.f..a.",
    ".....b.",
    ".......",
  ]),
  example("flow-4", { de: "Um die Ecke", en: "Around the Corner" }, 8, [
    "..h.d.a.", //
    "..g.e.b.",
    "........",
    "g.fe...a",
    "fh......",
    "....b...",
    "cd..####",
    ".....c##",
  ]),
  example("flow-5", { de: "Zehn auf einen Streich", en: "Ten at One Blow" }, 10, [
    "........", //
    ".fg..hg.",
    "fe......",
    "a...hi..",
    "b.a.d.ij",
    ".bc.e.d.",
    "......c.",
    "..j.....",
  ]),
];
