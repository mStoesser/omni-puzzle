import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { WordSearchData, WordSearchMove, WordSearchState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const wordSearchRules: PuzzleRules<WordSearchData, WordSearchState, WordSearchMove> = {
  id: "wordsearch",
  version: 1,
  ranking: "time", // always one move per word; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  texts: (data) => (data.secret === undefined ? [] : [data.secret]),
  themeRoles: ["board", "figure", "accent"],
};
