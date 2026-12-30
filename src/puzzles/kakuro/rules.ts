import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { KakuroData, KakuroMove, KakuroState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

export const kakuroRules: PuzzleRules<KakuroData, KakuroState, KakuroMove> = {
  id: "kakuro",
  version: 1,
  ranking: "time", // the number of entries says nothing; fastest wins
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve, // for hints; its length is always the number of empty cells
  measure,
  themeRoles: ["board", "line", "wall", "figure", "piece"],
  themeFixed: [CONFLICT_COLOR], // digits that do not fit
};
