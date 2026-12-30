import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { CipherData, CipherMove, CipherState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const cipherRules: PuzzleRules<CipherData, CipherState, CipherMove> = {
  id: "cipher",
  version: 1,
  ranking: "time", // the number of guesses says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  measure,
  texts: (data) => [data.text],
  themeRoles: ["board", "line", "figure", "piece"],
};
