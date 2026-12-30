import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { BridgesData, BridgesMove, BridgesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const bridgesRules: PuzzleRules<BridgesData, BridgesState, BridgesMove> = {
  id: "bridges",
  version: 1,
  ranking: "time", // the number of taps says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints: toward the only solution
  measure,
  themeRoles: ["board", "line", "figure", "piece", "done"],
  themeFixed: [CONFLICT_COLOR], // too many bridges
};
