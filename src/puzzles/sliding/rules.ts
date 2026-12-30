import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, imageKeys, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { SlidingData, SlidingMove, SlidingState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const slidingRules: PuzzleRules<SlidingData, SlidingState, SlidingMove> = {
  id: "sliding",
  version: 1,
  ranking: "moves",
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // not the shortest way, so `measure` keeps it from counting as minMoves
  measure,
  imageKeys,
  themeRoles: ["board", "line", "piece"],
};
