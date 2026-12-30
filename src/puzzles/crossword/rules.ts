import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, texts, validate } from "./logic.ts";
import type { CrosswordData, CrosswordMove, CrosswordState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const crosswordRules: PuzzleRules<CrosswordData, CrosswordState, CrosswordMove> = {
  id: "crossword",
  version: 1,
  ranking: "time", // the number of letters entered says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints
  measure,
  texts,
  themeRoles: ["board", "line", "wall", "figure", "accent", "target"],
};
