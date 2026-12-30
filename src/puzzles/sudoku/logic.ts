// Sudoku: every row, column and box holds every digit once. Boards of 4, 6 or 9; givens cannot be changed.
// The data holds only the givens, and validate accepts only boards with exactly one solution (see solver.ts).

import { applyDigit } from "../../core/digit-grid.ts";
import type { DigitMove, DigitState } from "../../core/digit-grid.ts";
import { analyze } from "./solver.ts";

/** One string per row: "1"–"9" = given, "." = empty. The size of the board is the number of rows. */
export type SudokuData = { rows: string[] };

/** `cells`: like the rows, joined, with what the player entered; see core/digit-grid.ts. */
export type SudokuState = DigitState;

export type SudokuMove = DigitMove;

/** Width and height of a box per board size. */
export const BOXES: Readonly<Record<number, { w: number; h: number }>> = { 4: { w: 2, h: 2 }, 6: { w: 3, h: 2 }, 9: { w: 3, h: 3 } };
export const SIZES = [4, 6, 9] as const;

export type ProblemCode = "conflict" | "already-solved" | "unsolvable" | "ambiguous" | "too-hard";

export type Problem = { code: ProblemCode; digit?: string };

export type Geometry = {
  n: number;
  /** All rows, columns and boxes as lists of cells. */
  units: readonly (readonly number[])[];
  /** Per cell: the other cells that share a unit with it. */
  peers: readonly (readonly number[])[];
};

const geometries = new Map<number, Geometry>();

export function geometry(n: number): Geometry {
  let g = geometries.get(n);
  if (g) return g;
  const { w, h } = BOXES[n]!;
  const range = [...Array(n).keys()];
  const units = [
    ...range.map((y) => range.map((x) => y * n + x)),
    ...range.map((x) => range.map((y) => y * n + x)),
    ...range.map((b) => range.map((i) => (Math.floor(b / (n / w)) * h + Math.floor(i / w)) * n + (b % (n / w)) * w + (i % w))),
  ];
  const peers = Array.from({ length: n * n }, (_, cell) => [...new Set(units.filter((u) => u.includes(cell)).flat())].filter((c) => c !== cell));
  geometries.set(n, (g = { n, units, peers }));
  return g;
}

export function createDefault(): SudokuData {
  return { rows: ["..9635...", "43.12.8.9", ".2....3.1", ".....45..", ".82.1...6", "6...7.19.", ".....1...", "261.937..", "34.786..2"] };
}

/** Cells whose digit appears again in one of their units. */
export function conflicts(cells: string, n: number): Set<number> {
  const out = new Set<number>();
  for (const [cell, peers] of geometry(n).peers.entries()) {
    if (cells[cell] !== "." && peers.some((p) => cells[p] === cells[cell])) out.add(cell);
  }
  return out;
}

export function findProblems(data: SudokuData): Problem[] {
  const cells = data.rows.join("");
  const [conflict] = conflicts(cells, data.rows.length);
  if (conflict !== undefined) return [{ code: "conflict", digit: cells[conflict]! }];
  if (!cells.includes(".")) return [{ code: "already-solved" }];
  const { status } = analyze(data);
  if (status === "unique") return [];
  return [{ code: status === "none" ? "unsolvable" : status === "multiple" ? "ambiguous" : "too-hard" }];
}

export function validate(raw: unknown): SudokuData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): SudokuData {
  const rows = (raw as { rows?: unknown } | null | undefined)?.rows;
  if (!Array.isArray(rows) || !(SIZES as readonly number[]).includes(rows.length)) throw new Error("rows");
  const n = rows.length;
  for (const row of rows) {
    if (typeof row !== "string" || row.length !== n || [...row].some((c) => c !== "." && !(c >= "1" && c <= String(n)))) throw new Error("row");
  }
  return { rows: rows as string[] };
}

export function initState(data: SudokuData): SudokuState {
  const cells = data.rows.join("");
  return { cells, notes: Array<number>(cells.length).fill(0) };
}

export function isGiven(data: SudokuData, cell: number): boolean {
  const n = data.rows.length;
  return data.rows[Math.floor(cell / n)]?.[cell % n] !== ".";
}

export function applyMove(data: SudokuData, state: SudokuState, move: SudokuMove): SudokuState | null {
  const n = data.rows.length;
  return applyDigit(state, move, { max: n, fixed: (cell) => isGiven(data, cell), peers: (cell) => geometry(n).peers[cell]! });
}

export function isSolved(data: SudokuData, state: SudokuState): boolean {
  return !state.cells.includes(".") && conflicts(state.cells, data.rows.length).size === 0;
}
