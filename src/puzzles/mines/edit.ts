import { shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, neighbors, widthOf } from "./logic.ts";
import type { MinesData } from "./logic.ts";
import { analyze } from "./solver.ts";

/** "*" switches a mine, "." clears, "start" moves the start (and clears its cell). Same object if nothing changes. */
export function setCell(data: MinesData, tool: string, x: number, y: number): MinesData {
  const current = data.rows[y]?.[x];
  if (current === undefined) return data;
  const cell = y * widthOf(data) + x;
  const next = tool === "*" && current === "." ? "*" : ".";
  const rows = next === current ? data.rows : data.rows.map((row, r) => (r === y ? row.slice(0, x) + next + row.slice(x + 1) : row));
  const start = tool === "start" ? cell : data.start;
  return rows === data.rows && start === data.start ? data : { rows, start };
}

/** Another size; what lies outside is lost, a start there moves inside. */
export function resize(data: MinesData, width: number, height: number): MinesData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  const [x, y] = [Math.min(width - 1, data.start % widthOf(data)), Math.min(height - 1, Math.floor(data.start / widthOf(data)))];
  return { rows: Array.from({ length: height }, (_, r) => (data.rows[r] ?? "").slice(0, width).padEnd(width, ".")), start: y * width + x };
}

/** A usual number of mines: about one cell in six. */
export const usualMines = (count: number) => Math.round(count / 6);

const TRIES = 400;

/** Random mines on a board of this size with this start, solvable without guessing; null if none was found. */
export function randomize(data: MinesData, random: Random, mines = usualMines(data.rows.length * widthOf(data))): MinesData | null {
  const width = widthOf(data);
  const height = data.rows.length;
  // Nothing next to the start, so there is something to begin with.
  const free = new Set([data.start, ...neighbors(width, height)[data.start]!]);
  const places = Array.from({ length: width * height }, (_, i) => i).filter((i) => !free.has(i));
  for (let i = 0; i < TRIES; i++) {
    const chosen = new Set(shuffled(places, random).slice(0, mines));
    const next = {
      rows: Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => (chosen.has(y * width + x) ? "*" : ".")).join("")),
      start: data.start,
    };
    if (analyze(next).status === "solvable") return next;
  }
  return null;
}
