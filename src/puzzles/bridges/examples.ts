import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { BridgesData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize); solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, rows: string[]) {
  const doc: PuzzleDocument<BridgesData> = {
    format: 1,
    type: "bridges",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows },
  };
  return { id, doc, title };
}

export const bridgesExamples = [
  example("bridges-1", { de: "Kleine Inselgruppe", en: "Small Archipelago" }, [
    "..1.2..", //
    ".1....1",
    "....2..",
    ".5.3..3",
    ".......",
    "...1...",
    ".3..4.4",
  ]),
  example("bridges-2", { de: "Fährverbindungen", en: "Ferry Lines" }, [
    "..3.2.1.", //
    "1.......",
    "....4.5.",
    "........",
    "3.5.3.4.",
    "........",
    "...1..2.",
    "1.3..2..",
  ]),
  example("bridges-3", { de: "Sieben Buchten", en: "Seven Bays" }, [
    "3.5.6..2.", //
    "........1",
    "......2..",
    "3...2...3",
    "..3...4..",
    "........3",
    "3...2.3..",
    ".........",
    "2.4...4.3",
  ]),
  example("bridges-4", { de: "Das weite Meer", en: "The Open Sea" }, [
    ".2...4..3.1", //
    "...2...3.4.",
    "........1..",
    ".4.6.6.3...",
    "1........4.",
    ".2.2....2..",
    ".......1.2.",
    "3.3..5..3..",
    "...........",
    ".1...3..4.2",
    "3.2........",
  ]),
];
