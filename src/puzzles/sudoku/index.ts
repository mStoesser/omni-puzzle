import { svg } from "lit-html";
import type { PuzzleType } from "../../core/types.ts";
import { problems, renderEditor } from "./editor.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";
import { renderPlay, renderPreview } from "./render.ts";
import { sudokuRules } from "./rules.ts";
import { tutorial } from "./tutorial.ts";

export const sudoku: PuzzleType<SudokuData, SudokuState, SudokuMove> = {
  ...sudokuRules,
  name: "sudokuName",
  description: "sudokuDescription",
  group: "numbers",
  // A 3×3 box with a 1 in it.
  icon: svg`<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/><path d="M3 9h18"/><path d="M3 15h18"/>`,
  color: { dark: "#A9BCD0", light: "#4A6078" },
  controls: { moves: false },
  problems,
  themeParts: { board: "sdPartBoard", line: "sdPartLine", piece: "sdPartPiece", figure: "sdPartFigure", fixed: "sdPartFixed" },
  tutorial,
  renderPlay,
  renderEditor,
  renderPreview,
};
