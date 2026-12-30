import type { ExampleTitle, PuzzleDocument } from "../../core/types.ts";
import type { SudokuData } from "./logic.ts";

// Original puzzles, generated with edit.ts (complete): exactly one solution each. No minMoves: every Sudoku takes as
// many entries as it has empty cells. examples.test.ts checks solution and level.

function example(id: string, title: ExampleTitle, rows: string[]) {
  const doc: PuzzleDocument<SudokuData> = {
    format: 1,
    type: "sudoku",
    typeVersion: 1,
    meta: { title: title.de, createdAt: "2026-12-30T00:00:00.000Z", verified: true },
    data: { rows },
  };
  return { id, doc, title };
}

export const sudokuExamples = [
  example("sudoku-1", { de: "Vier mal vier", en: "Four by Four" }, [".3..", ".42.", ".1..", "...4"]),
  example("sudoku-2", { de: "Sechserpack", en: "Six Pack" }, ["......", "26..1.", "62....", ".54..2", "...3.6", ".4...."]),
  example("sudoku-3", { de: "Der Klassiker", en: "The Classic" }, [
    "..18.6.2.", //
    ".9..12768",
    "..67....9",
    "5..1.4..6",
    ".18.69..7",
    "..9.5....",
    ".8......2",
    ".....154.",
    "9..6.38.1",
  ]),
  example("sudoku-4", { de: "Um die Ecke gedacht", en: "Lateral Thinking" }, [
    "4......6.", //
    "2.1......",
    "....43.25",
    "......58.",
    "6...3...7",
    "8...5..1.",
    ".6...7...",
    "..94...36",
    "7.49.68..",
  ]),
  example("sudoku-5", { de: "Harte Nuss", en: "Tough Nut" }, [
    "..7.98...", //
    "...1..4..",
    "...4..729",
    "......85.",
    ".5.......",
    "3.4.7....",
    "...26...4",
    "..18....5",
    "5...3...6",
  ]),
];
