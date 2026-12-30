import type { FixedColor } from "../../core/puzzle-theme.ts";
import type { PuzzleRules } from "../../core/types.ts";
import { applyMove, createDefault, initState, isSolved, parseDraft, validate } from "./logic.ts";
import type { FlowData, FlowMove, FlowState } from "./logic.ts";
import { solve } from "./solver.ts";

/**
 * The colors to connect belong to the rules, so themes cannot change them (like the laser colors): light variant on
 * light boards, dark variant on dark ones. The dots also carry letters.
 */
export const FLOW_COLORS: Record<string, FixedColor> = {
  a: { light: "#d92d20", dark: "#ff6b60" }, // red
  b: { light: "#2563eb", dark: "#6ea0ff" }, // blue
  c: { light: "#15803d", dark: "#4ade80" }, // green
  d: { light: "#c2620a", dark: "#ffa63d" }, // orange
  e: { light: "#7c3aed", dark: "#b794ff" }, // purple
  f: { light: "#0b7f92", dark: "#35d3e6" }, // turquoise
  g: { light: "#d0287a", dark: "#ff8fcb" }, // pink
  h: { light: "#6f4420", dark: "#c99a6b" }, // brown
  i: { light: "#857000", dark: "#f2dc4a" }, // yellow
  j: { light: "#475569", dark: "#c3cddb" }, // gray
};

export const flowRules: PuzzleRules<FlowData, FlowState, FlowMove> = {
  id: "flow",
  version: 1,
  ranking: "moves", // one stroke = one move; ties broken by time
  createDefault,
  validate,
  parseDraft,
  initState,
  applyMove,
  isSolved,
  solve,
  levels: { easy: 5, medium: 7 }, // = number of colors
  themeRoles: ["board", "line", "wall"],
  themeFixed: Object.values(FLOW_COLORS),
};
