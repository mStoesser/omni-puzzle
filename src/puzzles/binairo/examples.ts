import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { BinairoData } from "./logic.ts";

// Original boards, generated with edit.ts (complete): exactly one solution each; solver.test.ts checks the levels.

function example(id: string, title: ExampleTitle, rows: string[]) {
  const doc: PuzzleDocument<BinairoData> = {
    format: 1,
    type: "binairo",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows },
  };
  return { id, doc, title };
}

export const binairoExamples = [
  example("binairo-1", { de: "Morgenrot", en: "Dawn" }, [
    ".0..", //
    "..0.",
    "1...",
    "1.0.",
  ]),
  example("binairo-2", { de: "Tag und Nacht", en: "Day and Night" }, [
    ".0....", //
    "..11..",
    "...1.0",
    "..0...",
    "1.....",
    "...0.0",
  ]),
  example("binairo-3", { de: "Sonnenwende", en: "Solstice" }, [
    "00..1...", //
    ".0...00.",
    "........",
    "........",
    "0......0",
    ".....0..",
    ".1...0.0",
    "....1...",
  ]),
  example("binairo-4", { de: "Finsternis", en: "Eclipse" }, [
    "0..1..0...", //
    "1.1....1..",
    "........00",
    "..0.......",
    "1...1....1",
    "....1...1.",
    ".......0..",
    "...0.11...",
    "1.1.....0.",
    "....0.1...",
  ]),
];
