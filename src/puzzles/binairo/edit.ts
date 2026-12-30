import type { Level } from "../../core/difficulty.ts";
import { shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { SIZES } from "./logic.ts";
import type { BinairoData } from "./logic.ts";
import { search } from "./solver.ts";

const fromCells = (cells: string, n: number): BinairoData => ({ rows: Array.from({ length: n }, (_, y) => cells.slice(y * n, (y + 1) * n)) });

/** Puts a sign on a cell ("." = empty); the same one again removes it. Same object if nothing changes. */
export function setGiven(data: BinairoData, sign: string, x: number, y: number): BinairoData {
  const current = data.rows[y]?.[x];
  if (current === undefined) return data;
  const next = sign === current ? "." : sign;
  if (next === current) return data;
  return { rows: data.rows.map((row, r) => (r === y ? row.slice(0, x) + next + row.slice(x + 1) : row)) };
}

export function emptyBoard(n: number): BinairoData {
  return { rows: Array.from({ length: n }, () => ".".repeat(n)) };
}

/** The next larger (+1) or smaller (-1) board, empty: signs cannot be carried over in a useful way. */
export function changeSize(data: BinairoData, step: 1 | -1): BinairoData {
  const n = SIZES[SIZES.indexOf(data.rows.length as (typeof SIZES)[number]) + step];
  return n === undefined ? data : emptyBoard(n);
}

/**
 * Adds givens until there is exactly one solution, and only as many as needed: a random solution of what is there,
 * from which every added sign that is not needed is taken out again. Null if the givens have no solution. The
 * board gets no harder than `hardest`.
 */
export function complete(data: BinairoData, random: Random, hardest: Level = 3): BinairoData | null {
  const n = data.rows.length;
  const givens = data.rows.join("");
  const [solution] = search(givens, n, 1, random).solutions;
  if (!solution) return null;
  const cells = [...solution];
  for (const cell of shuffled([...givens].flatMap((c, i) => (c === "." ? [i] : [])), random)) {
    cells[cell] = ".";
    const { solutions, complete, level } = search(cells.join(""), n, 2);
    if (!complete || solutions.length !== 1 || level > hardest) cells[cell] = solution[cell]!;
  }
  return fromCells(cells.join(""), n);
}

/** A random board of this size with exactly one solution, easy or medium; replaces everything. */
export function randomize(data: BinairoData, random: Random): BinairoData {
  return complete(emptyBoard(data.rows.length), random, random() < 0.5 ? 1 : 2) ?? data;
}
