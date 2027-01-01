import { CONFLICT_COLOR } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { GearsData, GearsMove, GearsState } from "./logic.ts";
import { solve } from "./solver.ts";

export const gearsRules: PuzzleRules<GearsData, GearsState, GearsMove> = {
  id: "gears",
  version: 1,
  ranking: "moves", // the fewest gears, and none put in for nothing
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  levels: { easy: 3, medium: 5 },
  themeRoles: ["board", "line", "wall", "piece", "accent", "target", "done"],
  themeFixed: [CONFLICT_COLOR],
};
