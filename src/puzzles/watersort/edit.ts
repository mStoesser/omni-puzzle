import { COLOR_IDS, LIMITS } from "./logic.ts";
import type { WaterData } from "./logic.ts";
import { solve } from "./solver.ts";

/** "erase" or a color to put in ("a"–"j"). */
export type Tool = string;

export const TOOLS: readonly Tool[] = [...COLOR_IDS, "erase"];

/**
 * Applies a tool to a portion (`level` counted from the bottom). A color tool changes the portion there or, above the
 * water, adds one on top; the eraser takes the portion out and what is above it sinks. Same object if nothing changes.
 */
export function applyTool(data: WaterData, tool: Tool, glass: number, level: number): WaterData {
  const old = data.glasses[glass];
  if (old === undefined || level < 0 || level >= data.size) return data;
  const at = Math.min(level, old.length);
  if (tool === "erase" && at === old.length) return data;
  const next = old.slice(0, at) + (tool === "erase" ? "" : tool) + old.slice(at + 1);
  return next === old ? data : { ...data, glasses: data.glasses.map((g, i) => (i === glass ? next : g)) };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

/** More glasses are empty ones at the end; fewer drops the last ones. */
export function setGlasses(data: WaterData, count: number): WaterData {
  const n = clamp(count, LIMITS.minGlasses, LIMITS.maxGlasses);
  if (n === data.glasses.length) return data;
  return { ...data, glasses: Array.from({ length: n }, (_, i) => data.glasses[i] ?? "") };
}

/** Another number of portions per glass; what is above it is cut. */
export function setSize(data: WaterData, value: number): WaterData {
  const size = clamp(value, LIMITS.minSize, LIMITS.maxSize);
  return size === data.size ? data : { size, glasses: data.glasses.map((g) => g.slice(0, size)) };
}

const TRIES = 60;

/**
 * Random water for this number of glasses: two stay empty (one if there are only three). Solvable; replaces everything.
 * With two portions per glass nearly every mix is solvable, with more a few tries find one.
 */
export function randomize(data: WaterData, random: () => number): WaterData {
  const { size } = data;
  const count = data.glasses.length;
  const colors = Math.min(LIMITS.maxColors, count - (count > 3 ? 2 : 1));
  const empty = Array.from({ length: count - colors }, () => "");
  let last: WaterData = data;
  for (let i = 0; i < TRIES; i++) {
    const water = [...COLOR_IDS.slice(0, colors).repeat(size)];
    for (let k = water.length - 1; k > 0; k--) {
      const j = Math.floor(random() * (k + 1));
      [water[k], water[j]] = [water[j]!, water[k]!];
    }
    last = { size, glasses: [...Array.from({ length: colors }, (_, g) => water.slice(g * size, (g + 1) * size).join("")), ...empty] };
    const result = solve(last, { maxNodes: 40_000 });
    if (result.status === "solved" && result.moves.length > 0) return last;
  }
  return last;
}
