import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, texts, validate } from "./logic.ts";
import type { SortingData, SortingMove, SortingState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const sortingRules: PuzzleRules<SortingData, SortingState, SortingMove> = {
  id: "sorting",
  version: 1,
  ranking: "moves", // every try counts, so guessing costs places
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints
  measure,
  texts,
  themeRoles: ["board", "line", "figure", "accent", "done"],
  themeFixed: [CONFLICT_COLOR],
};
