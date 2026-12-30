import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { geometry, initState, isGiven } from "./logic.ts";
import type { SudokuData, SudokuMove, SudokuState } from "./logic.ts";

/** Digits as bits: 1 << digit. */
const bitsOf = (n: number) => (1 << (n + 1)) - 2;
const isSingle = (bits: number) => bits !== 0 && (bits & (bits - 1)) === 0;
const digitOf = (bit: number) => 31 - Math.clz32(bit);

function count(bits: number): number {
  let n = 0;
  for (let b = bits; b !== 0; b &= b - 1) n++;
  return n;
}

// --- Searching for solutions ---

/** Search steps before the analysis gives up; the same in editor, app and server. */
const MAX_STEPS = 20_000;

/**
 * Up to `max` solutions of the givens. Always goes on with the cell or digit that has the fewest places left; with
 * `random` the order of the tries is random. null = gave up.
 */
export function search(cells: string, n: number, max: number, random?: () => number): string[] | null {
  const { units, peers } = geometry(n);
  const all = bitsOf(n);
  const grid = [...cells].map((c) => (c === "." ? 0 : 1 << Number(c)));
  const found: string[] = [];
  let steps = 0;

  /** False = stop everything (enough solutions, or given up). */
  const go = (): boolean => {
    if (++steps > MAX_STEPS) return false;
    let options: [cell: number, bit: number][] | null = null;
    const possible = new Array<number>(grid.length).fill(0);
    let empty = false;
    for (let cell = 0; cell < grid.length; cell++) {
      if (grid[cell] !== 0) continue;
      empty = true;
      let bits = all;
      for (const p of peers[cell]!) bits &= ~grid[p]!;
      if (bits === 0) return true;
      possible[cell] = bits;
      if (options === null || count(bits) < options.length) {
        options = [];
        for (let b = bits; b !== 0; b &= b - 1) options.push([cell, b & -b]);
      }
    }
    if (!empty) {
      found.push(grid.map(digitOf).join(""));
      return found.length < max;
    }
    if (options!.length > 1) {
      // Perhaps a digit has fewer places in some row, column or box.
      for (const unit of units) {
        let missing = all;
        for (const cell of unit) missing &= ~grid[cell]!;
        for (; missing !== 0; missing &= missing - 1) {
          const bit = missing & -missing;
          const places = unit.filter((cell) => (possible[cell]! & bit) !== 0);
          if (places.length === 0) return true;
          if (places.length < options!.length) options = places.map((cell) => [cell, bit]);
        }
      }
    }
    if (random) options!.sort(() => random() - 0.5);
    for (const [cell, bit] of options!) {
      grid[cell] = bit;
      const on = go();
      grid[cell] = 0;
      if (!on) return false;
    }
    return true;
  };

  const complete = go();
  return complete || found.length >= max ? found : null;
}

export type Analysis = { status: "unique" | "multiple" | "none" | "too-hard"; solutions: readonly string[] };

const analyses = new WeakMap<SudokuData, Analysis>();

/** Whether the givens have exactly one solution (they must not contradict each other); remembered per data object. */
export function analyze(data: SudokuData): Analysis {
  let result = analyses.get(data);
  if (!result) {
    const solutions = search(data.rows.join(""), data.rows.length, 2);
    result = solutions === null
      ? { status: "too-hard", solutions: [] }
      : { status: solutions.length === 0 ? "none" : solutions.length === 1 ? "unique" : "multiple", solutions };
    analyses.set(data, result);
  }
  return result;
}

// --- Solving like a person ---

/** A board with the digits still possible per cell (0 = filled). */
type Board = { n: number; possible: number[]; left: number };

function boardOf(cells: string, n: number): Board {
  const board: Board = { n, possible: Array<number>(cells.length).fill(bitsOf(n)), left: cells.length };
  for (const [cell, c] of [...cells].entries()) if (c !== ".") fill(board, cell, 1 << Number(c));
  return board;
}

function fill(board: Board, cell: number, bit: number) {
  board.possible[cell] = 0;
  board.left--;
  for (const p of geometry(board.n).peers[cell]!) board.possible[p]! &= ~bit;
}

type Step = { cell: number; bit: number };

/** A cell with one possible digit, or a digit with one place in a row, column or box; the latter is easier to see. */
function findSingle({ n, possible }: Board): Step | null {
  const { units } = geometry(n);
  // Boxes first: that is where players look first.
  for (let u = units.length - 1; u >= 0; u--) {
    let once = 0;
    let more = 0;
    for (const cell of units[u]!) {
      more |= once & possible[cell]!;
      once |= possible[cell]!;
    }
    once &= ~more;
    if (once === 0) continue;
    const bit = once & -once;
    return { cell: units[u]!.find((cell) => (possible[cell]! & bit) !== 0)!, bit };
  }
  const cell = possible.findIndex(isSingle);
  return cell < 0 ? null : { cell, bit: possible[cell]! };
}

/**
 * Removes possible digits with two common techniques: a digit whose places in one unit all lie in another one is
 * impossible in the rest of that one; two cells of a unit with the same two digits keep those for themselves.
 */
function eliminate({ n, possible }: Board): boolean {
  const { units } = geometry(n);
  let changed = false;
  const remove = (cell: number, bits: number) => {
    if ((possible[cell]! & bits) === 0) return;
    possible[cell]! &= ~bits;
    changed = true;
  };
  for (const unit of units) {
    for (let d = 1; d <= n; d++) {
      const bit = 1 << d;
      const places = unit.filter((cell) => (possible[cell]! & bit) !== 0);
      if (places.length < 2) continue;
      for (const other of units) {
        if (other === unit || !places.every((cell) => other.includes(cell))) continue;
        for (const cell of other) if (!places.includes(cell)) remove(cell, bit);
      }
    }
    for (const a of unit) {
      if (count(possible[a]!) !== 2) continue;
      const b = unit.find((cell) => cell !== a && possible[cell] === possible[a]);
      if (b === undefined) continue;
      const pair = possible[a]!;
      for (const cell of unit) if (cell !== a && cell !== b) remove(cell, pair);
    }
  }
  return changed;
}

/** Easy: single digits are enough; medium: also the two techniques above; hard: anything beyond. */
export function measure(data: SudokuData): Level {
  const board = boardOf(data.rows.join(""), data.rows.length);
  let level: Level = 1;
  while (board.left > 0) {
    const step = findSingle(board);
    if (step) fill(board, step.cell, step.bit);
    else if (eliminate(board)) level = 2;
    else return 3;
  }
  return level;
}

/**
 * The digits still to enter, wrong ones first, then in an order a person could find: the first is what a hint shows.
 */
export function solve(data: SudokuData, _limits: SolveLimits, from: SudokuState = initState(data)): SolveResult<SudokuMove> {
  const analysis = analyze(data);
  if (analysis.status === "too-hard") return { status: "aborted" };
  const solution = analysis.solutions[0];
  if (solution === undefined) return { status: "unsolvable" };
  const n = data.rows.length;
  const cells = [...from.cells];
  const moves: SudokuMove[] = [];
  for (const [cell, c] of cells.entries()) {
    if (c === "." || c === solution[cell] || isGiven(data, cell)) continue;
    cells[cell] = solution[cell]!;
    moves.push({ cell, digit: Number(solution[cell]) });
  }
  const board = boardOf(cells.join(""), n);
  while (board.left > 0) {
    let step = findSingle(board);
    if (!step && eliminate(board)) continue;
    if (!step) {
      // Beyond these techniques: the cell with the fewest digits left.
      let cell = -1;
      for (const [c, bits] of board.possible.entries()) if (bits !== 0 && (cell < 0 || count(bits) < count(board.possible[cell]!))) cell = c;
      step = { cell, bit: 1 << Number(solution[cell]) };
    }
    fill(board, step.cell, step.bit);
    moves.push({ cell: step.cell, digit: digitOf(step.bit) });
  }
  return { status: "solved", moves };
}
