import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { LoopData, LoopMove, LoopState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const loopRules: PuzzleRules<LoopData, LoopState, LoopMove> = {
  id: "loop",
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
  themeRoles: ["board", "line", "figure", "piece"],
  themeFixed: [CONFLICT_COLOR], // mistakes
};
