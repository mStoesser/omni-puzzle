import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { HanoiData, HanoiMove, HanoiState } from "./logic.ts";
import { solve } from "./solver.ts";

export const hanoiRules: PuzzleRules<HanoiData, HanoiState, HanoiMove> = {
  id: "hanoi",
  version: 1,
  ranking: "moves",
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  levels: { easy: 10, medium: 35 }, // the classic one: 3 discs 7, 4 discs 15, 5 discs 31, 6 discs 63 moves
  themeRoles: ["board", "wall", "piece"],
};
