import { SIZES } from "./logic.ts";
import type { SudokuData } from "./logic.ts";
import { search } from "./solver.ts";

/** Puts a digit into a cell ("." = empty); the same digit again removes it. Same object if nothing changes. */
export function setGiven(data: SudokuData, digit: string, x: number, y: number): SudokuData {
  const current = data.rows[y]?.[x];
  if (current === undefined) return data;
  const next = digit === current ? "." : digit;
  if (next === current) return data;
  return { rows: data.rows.map((row, r) => (r === y ? row.slice(0, x) + next + row.slice(x + 1) : row)) };
}

/** The next larger (+1) or smaller (-1) board, empty: digits cannot be carried over in a useful way. */
export function changeSize(data: SudokuData, step: 1 | -1): SudokuData {
  const n = SIZES[SIZES.indexOf(data.rows.length as (typeof SIZES)[number]) + step];
  return n === undefined ? data : emptyBoard(n);
}

export function emptyBoard(n: number): SudokuData {
  return { rows: Array.from({ length: n }, () => ".".repeat(n)) };
}

/** Givens a random board keeps at least, so it does not become too long. */
const KEEP: Readonly<Record<number, number>> = { 4: 4, 6: 12, 9: 30 };

/**
 * Adds givens until there is exactly one solution, and only as many as needed: a random solution of what is there,
 * from which every added digit that is not needed is taken out again. Null if the givens have no solution (or the
 * search gave up). `keep`: stop at this number of givens.
 */
export function complete(data: SudokuData, random: () => number, keep = 0): SudokuData | null {
  const n = data.rows.length;
  const givens = data.rows.join("");
  const [solution] = search(givens, n, 1, random) ?? [];
  if (!solution) return null;
  const cells = [...solution];
  const added = [...cells.keys()].filter((c) => givens[c] === ".");
  for (let i = added.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [added[i], added[j]] = [added[j]!, added[i]!];
  }
  let left = cells.length;
  for (const cell of added) {
    if (left <= keep) break;
    cells[cell] = ".";
    if (search(cells.join(""), n, 2)?.length === 1) left--;
    else cells[cell] = solution[cell]!;
  }
  const text = cells.join("");
  return { rows: Array.from({ length: n }, (_, y) => text.slice(y * n, (y + 1) * n)) };
}

/** A random board of this size with exactly one solution; replaces everything. */
export function randomize(data: SudokuData, random: () => number): SudokuData {
  const n = data.rows.length;
  return complete(emptyBoard(n), random, KEEP[n]) ?? data;
}
