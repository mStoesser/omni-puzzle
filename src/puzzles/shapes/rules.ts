import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { ShapesData, ShapesMove, ShapesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const shapesRules: PuzzleRules<ShapesData, ShapesState, ShapesMove> = {
  id: "shapes",
  version: 1,
  ranking: "time", // at best every piece is laid once
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  themeRoles: ["board", "line", "piece", "accent"],
};
