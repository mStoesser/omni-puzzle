import type { FixedColor } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

/** Digits that appear twice in a row, column or box; whatever the theme, they stay red (and get underlined). */
export const CONFLICT_COLOR: FixedColor = { light: "#c6262e", dark: "#ff7a70" };

export const sudokuRules: PuzzleRules<SudokuData, SudokuState, SudokuMove> = {
  id: "sudoku",
  version: 1,
  ranking: "time", // the number of entries says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints; its length is always the number of empty cells
  measure,
  themeRoles: ["board", "line", "figure", "piece"],
  themeFixed: [CONFLICT_COLOR],
};
