import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { RobotData, RobotMove, RobotState } from "./logic.ts";
import { solve } from "./solver.ts";

export const robotRules: PuzzleRules<RobotData, RobotState, RobotMove> = {
  id: "robot",
  version: 1,
  ranking: "moves", // every command written and every start counts, so short programs win
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  levels: { easy: 7, medium: 10 },
  themeRoles: ["board", "line", "wall", "figure", "accent", "target", "done"],
};
