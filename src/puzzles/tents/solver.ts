import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { around, initState, paired, widthOf } from "./logic.ts";
import type { TentsData, TentsMove, TentsState } from "./logic.ts";

/** Per cell: open, no tent, or tent. */
const OPEN = 0;
const NO = 1;
const TENT = 2;

type Line = { cells: readonly number[]; tents: number };
type Board = { width: number; count: number; trees: number[]; lines: Line[]; near: number[][]; touching: number[][] };

function boardOf(data: TentsData): Board {
  const width = widthOf(data);
  const cells = data.rows.join("");
  const all = [...cells].map((_, i) => i);
  return {
    width,
    count: cells.length,
    trees: all.filter((i) => cells[i] === "T"),
    lines: [
      ...data.across.map((tents, y) => ({ cells: all.filter((i) => Math.floor(i / width) === y), tents })),
      ...data.down.map((tents, x) => ({ cells: all.filter((i) => i % width === x), tents })),
    ],
    near: all.map((i) => around(i, width, cells.length, false)),
    touching: all.map((i) => around(i, width, cells.length, true)),
  };
}

/** Cells that can hold a tent at all: meadow beside a tree. */
function startOf(data: TentsData, board: Board): number[] {
  const cells = data.rows.join("");
  return [...cells].map((c, i) => (c !== "T" && board.near[i]!.some((n) => cells[n] === "T") ? OPEN : NO));
}

type Outcome = "changed" | "same" | "wrong";

/** Which cells are the same in every way to put `tents` tents that do not touch into a line. */
function arrange(line: Line, now: readonly number[]): { always: number[]; never: number[] } | null {
  const { cells, tents } = line;
  const hits = Array<number>(cells.length).fill(0);
  let ways = 0;
  const chosen: number[] = [];
  const go = (at: number, left: number) => {
    if (left === 0) {
      if (cells.slice(at).some((c) => now[c] === TENT)) return;
      ways++;
      for (const i of chosen) hits[i]!++;
      return;
    }
    for (let i = at; i < cells.length; i++) {
      if (now[cells[i]!] !== NO) {
        chosen.push(i);
        go(i + 2, left - 1);
        chosen.pop();
      }
      if (now[cells[i]!] === TENT) return; // must not be passed over
    }
  };
  go(0, tents);
  if (ways === 0) return null;
  return { always: cells.filter((_, i) => hits[i] === ways), never: cells.filter((_, i) => hits[i] === 0) };
}

/** One round of conclusions; `deep` also compares all ways to fill a row or column. `found` collects new tents. */
function conclude(board: Board, now: number[], deep: boolean, found?: number[]): Outcome {
  let changed = false;
  let wrong = false;
  const set = (cell: number, value: number) => {
    if (now[cell] === value) return;
    if (now[cell] !== OPEN) {
      wrong = true;
      return;
    }
    now[cell] = value;
    changed = true;
    if (value !== TENT) return;
    found?.push(cell);
    for (const n of board.touching[cell]!) set(n, NO);
  };
  for (const tree of board.trees) {
    const places = board.near[tree]!.filter((c) => now[c] !== NO);
    if (places.length === 0) return "wrong";
    if (places.length === 1) set(places[0]!, TENT);
  }
  for (const line of board.lines) {
    const tents = line.cells.filter((c) => now[c] === TENT).length;
    const open = line.cells.filter((c) => now[c] === OPEN);
    if (tents > line.tents || tents + open.length < line.tents) return "wrong";
    if (tents === line.tents) for (const c of open) set(c, NO);
    else if (tents + open.length === line.tents) for (const c of open) set(c, TENT);
    else if (deep) {
      const ways = arrange(line, now);
      if (!ways) return "wrong";
      for (const c of ways.always) set(c, TENT);
      for (const c of ways.never) set(c, NO);
    }
    if (wrong) return "wrong";
  }
  return wrong ? "wrong" : changed ? "changed" : "same";
}

/** Goes on until nothing follows any more. */
function settle(board: Board, now: number[], found?: number[]): { ok: boolean; deep: boolean } {
  let deep = false;
  for (;;) {
    let outcome = conclude(board, now, false, found);
    if (outcome === "same") {
      outcome = conclude(board, now, true, found);
      if (outcome === "changed") deep = true;
    }
    if (outcome !== "changed") return { ok: outcome === "same", deep };
  }
}

const textOf = (board: Board, now: readonly number[]) => {
  const trees = new Set(board.trees);
  return now.map((v, i) => (trees.has(i) ? "T" : v === TENT ? "A" : ".")).join("");
};

export type Analysis = { status: "unique" | "multiple" | "none" | "too-hard"; solutions: readonly string[]; level: Level };

/** Guesses before the analysis gives up; the same in editor, app and server. */
const MAX_GUESSES = 3000;
const analyses = new WeakMap<TentsData, Analysis>();

/** All solutions up to two, and how hard the board is; remembered per data object. */
export function analyze(data: TentsData): Analysis {
  let result = analyses.get(data);
  if (!result) analyses.set(data, (result = search(data)));
  return result;
}

function search(data: TentsData): Analysis {
  const board = boardOf(data);
  const solutions: string[] = [];
  let guesses = 0;
  let level: Level = 1;
  const go = (now: number[]): boolean => {
    const { ok, deep } = settle(board, now);
    if (!ok) return true;
    if (deep && level === 1) level = 2;
    // The tree with the fewest places left; without one, any open cell.
    let cell = now.indexOf(OPEN);
    if (cell < 0) {
      const text = textOf(board, now);
      if (paired(text, board.width)) solutions.push(text);
      return solutions.length < 2;
    }
    let fewest = Infinity;
    for (const tree of board.trees) {
      const places = board.near[tree]!.filter((c) => now[c] === OPEN);
      if (places.length === 0 || places.length >= fewest || board.near[tree]!.some((c) => now[c] === TENT)) continue;
      fewest = places.length;
      cell = places[0]!;
    }
    level = 3;
    if (++guesses > MAX_GUESSES) return false;
    for (const value of [TENT, NO]) {
      const next = [...now];
      next[cell] = value;
      if (value === TENT) for (const n of board.touching[cell]!) next[n] = NO;
      if (!go(next)) return false;
    }
    return true;
  };
  go(startOf(data, board));
  if (guesses > MAX_GUESSES && solutions.length < 2) return { status: "too-hard", solutions, level };
  return { status: solutions.length === 0 ? "none" : solutions.length === 1 ? "unique" : "multiple", solutions, level };
}

/** Easy: one look at a tree or a row is enough; medium: compare the ways to fill a row; hard: beyond that. */
export function measure(data: TentsData): Level {
  return analyze(data).level;
}

/** Wrong tents away first, then the missing ones in an order a person could find: the first is what a hint shows. */
export function solve(data: TentsData, _limits: SolveLimits, from: TentsState = initState(data)): SolveResult<TentsMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const solution = solutions[0];
  if (solution === undefined) return { status: "unsolvable" };
  const moves: TentsMove[] = [];
  const wrong = [...from.cells].flatMap((c, i) => (c === "A" && solution[i] !== "A" ? [i] : []));
  for (const cell of wrong) moves.push({ cells: [cell], mark: "." });

  const board = boardOf(data);
  const now = startOf(data, board);
  const place = (cell: number) => {
    now[cell] = TENT;
    for (const n of board.touching[cell]!) now[n] = NO;
  };
  for (const [i, c] of [...from.cells].entries()) if (c === "A" && solution[i] === "A") place(i);
  const placed = new Set<number>();
  for (;;) {
    const found: number[] = [];
    settle(board, now, found);
    for (const cell of found) if (from.cells[cell] !== "A" && !placed.has(cell)) placed.add(cell);
    // Where conclusions end, the solution helps.
    const next = [...solution].findIndex((c, i) => c === "A" && now[i] === OPEN);
    if (next < 0) break;
    place(next);
    placed.add(next);
  }
  for (const cell of placed) moves.push({ cells: [cell], mark: "A" });
  return { status: "solved", moves };
}
