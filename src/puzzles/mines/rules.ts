import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { MinesData, MinesMove, MinesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const minesRules: PuzzleRules<MinesData, MinesState, MinesMove> = {
  id: "mines",
  version: 1,
  ranking: "time", // the number of taps says little; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints: one safe cell after the other
  measure,
  themeRoles: ["board", "line", "wall", "figure", "piece"],
  themeFixed: [CONFLICT_COLOR], // the opened mine
};
