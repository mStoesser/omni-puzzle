import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, around, counts, widthOf } from "./logic.ts";
import type { TentsData } from "./logic.ts";
import { analyze } from "./solver.ts";

const fromCells = (cells: string, width: number): TentsData => ({
  rows: Array.from({ length: cells.length / width }, (_, y) => cells.slice(y * width, (y + 1) * width)),
  ...counts(cells, width),
});

/** The board with the author's tents; a finished puzzle (a remix) gets them from its solution. */
export function draftOf(data: TentsData): TentsData {
  if (data.rows.some((r) => r.includes("A")) || data.across.every((n) => n === 0)) return data;
  const [solution] = analyze(data).solutions;
  return solution === undefined ? data : fromCells(solution, widthOf(data));
}

/** Puts a tree "T" or a tent "A" on a cell; the same one again, or ".", clears it. The numbers follow. */
export function setCell(data: TentsData, tool: string, x: number, y: number): TentsData {
  const board = draftOf(data);
  const width = widthOf(board);
  const current = board.rows[y]?.[x];
  if (current === undefined || !["T", "A", "."].includes(tool)) return data;
  const next = tool === current ? "." : tool;
  if (next === current) return data;
  const cells = board.rows.join("");
  const at = y * width + x;
  return fromCells(cells.slice(0, at) + next + cells.slice(at + 1), width);
}

/** Another size; what lies outside is lost. */
export function resize(data: TentsData, width: number, height: number): TentsData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  const { rows } = draftOf(data);
  const cells = Array.from({ length: height }, (_, y) => (rows[y] ?? "").slice(0, width).padEnd(width, ".")).join("");
  return fromCells(cells, width);
}

/** Boards tried before the best one is taken. */
const TRIES = 200;

/** A random board of this size with exactly one solution; null if none was found. */
export function randomize(width: number, height: number, random: Random): TentsData | null {
  const count = width * height;
  for (let i = 0; i < TRIES; i++) {
    const cells = Array<string>(count).fill(".");
    // About one cell in five gets a tent, together with its tree.
    let left = Math.round(count / 5);
    for (const tent of shuffled(cells.keys(), random)) {
      if (left === 0) break;
      if (cells[tent] !== "." || around(tent, width, count, true).some((n) => cells[n] === "A")) continue;
      const places = around(tent, width, count, false).filter((n) => cells[n] === ".");
      if (places.length === 0) continue;
      cells[tent] = "A";
      cells[pick(places, random)] = "T";
      left--;
    }
    const data = fromCells(cells.join(""), width);
    if (analyze(data).status === "unique") return data;
  }
  return null;
}
