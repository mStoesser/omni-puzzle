import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import { sudokuInfo } from "./info.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { sudokuRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sudoku: PuzzleType<SudokuData, SudokuState, SudokuMove> = {
  ...sudokuRules,
  ...sudokuInfo,
  controls: { moves: false },
  problems,
  themeParts: { board: "sdPartBoard", line: "sdPartLine", piece: "sdPartPiece", figure: "sdPartFigure", fixed: "sdPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};

// What src/puzzles/index.ts loads on demand.
export { sudoku as type };
export { sudokuExamples as examples } from "./examples.ts";
