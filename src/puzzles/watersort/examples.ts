import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { WaterData } from "./logic.ts";

// Original puzzles, generated with the solver: random mixes, picked for many pours. minMoves is checked by
// examples.test.ts.

function example(id: string, title: ExampleTitle, minMoves: number, size: number, glasses: string[]) {
  const doc: PuzzleDocument<WaterData> = {
    format: 1,
    type: "watersort",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true, minMoves },
    data: { size, glasses },
  };
  return { id, doc, title };
}

export const watersortExamples = [
  example("watersort-1", { de: "Drei Säfte", en: "Three Juices" }, 8, 3, ["cac", "cab", "bab", ""]),
  example("watersort-2", { de: "Vier Farben", en: "Four Colors" }, 14, 4, ["acbc", "dbab", "dcda", "abdc", "", ""]),
  example("watersort-3", { de: "An der Bar", en: "At the Bar" }, 21, 4, ["fadf", "afcb", "bced", "ecea", "dfda", "bcbe", "", ""]),
  example("watersort-4", { de: "Malkasten", en: "Paint Box" }, 28, 4, ["edad", "ehfc", "afbc", "gahc", "ahce", "dbfg", "gbfh", "dbeg", "", ""]),
  example("watersort-5", { de: "Im Farblabor", en: "In the Color Lab" }, 45, 5, [
    "dcdad", "jgaeh", "efgaf", "befgc", "jgchj", "haifh", "jbibi", "eidji", "hecgb", "dafcb", "", "",
  ]),
];
