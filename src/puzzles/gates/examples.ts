import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { GatesData } from "./logic.ts";

// Original circuits, the larger ones generated with edit.ts (randomize); solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, data: GatesData) {
  const doc: PuzzleDocument<GatesData> = {
    format: 1,
    type: "gates",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data,
  };
  return { id, doc, title };
}

export const gatesExamples = [
  example("gates-1", { de: "Erstes Licht", en: "First Light" }, {
    switches: 3,
    gates: [{ type: "and", from: [0, 1] }, { type: "not", from: [2] }, { type: "and", from: [3, 4] }],
    lamps: [{ from: 5, on: true }],
  }),
  example("gates-2", { de: "Zwei Lampen", en: "Two Lamps" }, {
    switches: 4,
    gates: [{ type: "not", from: [2] }, { type: "and", from: [0, 3] }, { type: "and", from: [0, 1] }, { type: "nor", from: [4, 5] }, { type: "nand", from: [2, 6] }],
    lamps: [{ from: 7, on: true }, { from: 8, on: false }],
  }),
  example("gates-3", { de: "Entweder-oder", en: "Either-Or" }, {
    switches: 5,
    gates: [
      { type: "xor", from: [3, 4] },
      { type: "nand", from: [0, 4] },
      { type: "xor", from: [1, 3] },
      { type: "and", from: [1, 2] },
      { type: "xor", from: [5, 6] },
      { type: "nand", from: [7, 8] },
      { type: "nor", from: [9, 10] },
    ],
    lamps: [{ from: 11, on: true }],
  }),
  example("gates-4", { de: "Dunkle Leitungen", en: "Dark Wires" }, {
    switches: 6,
    gates: [
      { type: "not", from: [3] },
      { type: "or", from: [1, 2] },
      { type: "nand", from: [0, 4] },
      { type: "and", from: [3, 7] },
      { type: "or", from: [1, 5] },
      { type: "or", from: [6, 10] },
      { type: "not", from: [8] },
    ],
    lamps: [{ from: 9, on: false }, { from: 11, on: false }, { from: 12, on: true }],
    dark: true,
  }),
];
