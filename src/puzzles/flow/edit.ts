import { COLOR_IDS, LIMITS, dots, height, isColor, width } from "./logic.ts";
import type { FlowData } from "./logic.ts";
import { hasUniqueSolution, randomBoard } from "./solver.ts";

export type Tool = "dot" | "wall" | "erase";

export const TOOLS: readonly Tool[] = ["dot", "wall", "erase"];

export function isTool(value: unknown): value is Tool {
  return TOOLS.includes(value as Tool);
}

/** The color the next dot gets: one that still lacks its second dot, else the first unused; null if all are used. */
export function nextColor(data: FlowData): string | null {
  const found = dots(data);
  for (const [color, cells] of found) if (cells.length === 1) return color;
  return [...COLOR_IDS].find((color) => !found.has(color)) ?? null;
}

/**
 * Applies a tool to cell (x, y). `toggle` (a tap, not painting) removes a wall with the wall tool; the dot tool always
 * removes a dot it meets. Returns the same object if nothing changes.
 */
export function applyTool(data: FlowData, tool: Tool, x: number, y: number, toggle = false): FlowData {
  const current = data.rows[y]?.[x];
  if (current === undefined) return data;
  let next = ".";
  if (tool === "wall") next = toggle && current === "#" ? "." : "#";
  if (tool === "dot" && !isColor(current)) {
    const color = nextColor(data);
    if (color === null) return data;
    next = color;
  }
  if (next === current) return data;
  return { rows: data.rows.map((row, ry) => (ry === y ? row.slice(0, x) + next + row.slice(x + 1) : row)) };
}

/** Changes the size; new cells are empty, cells outside the new size are cut. */
export function resize(data: FlowData, w: number, h: number): FlowData {
  const nw = clamp(w, LIMITS.minSize, LIMITS.maxSize);
  const nh = clamp(h, LIMITS.minSize, LIMITS.maxSize);
  if (nw === width(data) && nh === height(data)) return data;
  return { rows: Array.from({ length: nh }, (_, y) => (data.rows[y] ?? "").slice(0, nw).padEnd(nw, ".")) };
}

/** Boards tried for one with a single solution; larger boards take longer and rarely have one. */
const TRIES = 40;

/** A random solvable board of this size, with a single solution if one turns up. Replaces everything. */
export function randomize(data: FlowData, random: () => number): FlowData {
  const w = width(data);
  const h = height(data);
  const colors = clamp((w * h) / 7 + random() * 2, 2, Math.min(LIMITS.maxColors, Math.floor(w * h / 3)));
  let board = randomBoard(w, h, colors, random);
  for (let i = 1; i < (w * h > 49 ? 1 : TRIES) && !hasUniqueSolution(board, { maxNodes: 2_000 }); i++) {
    board = randomBoard(w, h, colors, random);
  }
  return board;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(value)));
}
