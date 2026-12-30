import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { TentsData, TentsMove, TentsState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const tentsRules: PuzzleRules<TentsData, TentsState, TentsMove> = {
  id: "tents",
  version: 1,
  ranking: "time", // the number of marks says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints; its length is always the number of tents
  measure,
  themeRoles: ["board", "line", "wall", "figure", "piece", "accent"],
  themeFixed: [CONFLICT_COLOR], // tents that touch, numbers exceeded
};
