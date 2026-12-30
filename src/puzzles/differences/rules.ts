import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, imageKeys, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { DifferencesData, DifferencesMove, DifferencesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const differencesRules: PuzzleRules<DifferencesData, DifferencesState, DifferencesMove> = {
  id: "differences",
  version: 1,
  ranking: "moves", // every wrong tap counts, so tapping everywhere does not pay
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  imageKeys,
  themeRoles: ["board", "line", "wall", "accent", "done"],
  themeFixed: [CONFLICT_COLOR], // the cross of a wrong tap
};
