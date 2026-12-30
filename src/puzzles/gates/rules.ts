import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { GatesData, GatesMove, GatesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const gatesRules: PuzzleRules<GatesData, GatesState, GatesMove> = {
  id: "gates",
  version: 1,
  ranking: "moves", // thinking first beats trying everything
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  themeRoles: ["board", "line", "wall", "figure", "piece", "accent", "target"],
};
