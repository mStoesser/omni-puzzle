import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { LoopData } from "./logic.ts";

// Original boards, generated with edit.ts (randomize); solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, rows: string[]) {
  const doc: PuzzleDocument<LoopData> = {
    format: 1,
    type: "loop",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows },
  };
  return { id, doc, title };
}

export const loopExamples = [
  example("loop-1", { de: "Kleine Runde", en: "Short Round" }, ["2....", "1..20", "...1.", "3..00", ".2..."]),
  example("loop-2", { de: "Spaziergang", en: "A Walk" }, [
    ".11...1", //
    "11....0",
    "..22100",
    "2..3.2.",
    "2..2.2.",
    "2..3...",
    "..12..0",
  ]),
  example("loop-3", { de: "Umwege", en: "Detours" }, [
    "21..22.1", //
    ".1311...",
    ".22..10.",
    "2.21.0.2",
    "3....1.3",
    ".02.2.1.",
    "0.1....2",
    "..01.013",
  ]),
  example("loop-4", { de: "Die lange Wanderung", en: "The Long Hike" }, [
    "2.1..1.1..", //
    "1.2.1....1",
    "2..2.00..2",
    ".23...221.",
    "2.3..31...",
    "..20.2..1.",
    "2220.2...3",
    "..3..20..1",
    "..3...1...",
    "0.12..00..",
  ]),
];
