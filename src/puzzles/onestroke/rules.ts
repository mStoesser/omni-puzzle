import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { OneStrokeData, OneStrokeMove, OneStrokeState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const onestrokeRules: PuzzleRules<OneStrokeData, OneStrokeState, OneStrokeMove> = {
  id: "onestroke",
  version: 1,
  ranking: "time", // every solution has one move per line
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  themeRoles: ["board", "line", "figure", "piece"],
};
