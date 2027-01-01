import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, texts, validate } from "./logic.ts";
import type { MastermindData, MastermindMove, MastermindState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const mastermindRules: PuzzleRules<MastermindData, MastermindState, MastermindMove> = {
  id: "mastermind",
  version: 1,
  ranking: "time", // the number of marks says nothing
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints
  measure,
  texts,
  themeRoles: ["board", "line", "figure", "accent"],
  themeFixed: [CONFLICT_COLOR],
};
