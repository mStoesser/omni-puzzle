import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, isOver, mineCount, neighbors, numbersOf, spread, widthOf } from "./logic.ts";
import type { MinesData, MinesMove, MinesState } from "./logic.ts";

/** A set of covered cells with a known number of mines. */
type Clue = { cells: number[]; mines: number };

type Finding = { safe: number[]; level: Level } | "stuck" | "too-hard";

/** Steps of the exact comparison before it gives up. */
const MAX_STEPS = 60_000;

/** What an open board says, without the cells already known. */
function cluesOf(data: MinesData, cells: string, numbers: readonly number[], mine: ReadonlySet<number>, safe: ReadonlySet<number>): Clue[] {
  const near = neighbors(widthOf(data), data.rows.length);
  const clues: Clue[] = [];
  for (let i = 0; i < cells.length; i++) {
    if (cells[i] !== "o" || numbers[i] === 0) continue;
    const covered = near[i]!.filter((n) => cells[n] !== "o");
    const open = covered.filter((n) => !mine.has(n) && !safe.has(n));
    if (open.length > 0) clues.push({ cells: open, mines: numbers[i]! - covered.filter((n) => mine.has(n)).length });
  }
  return clues;
}

/**
 * Cells that are surely free, with the easiest way to see it: from one number (1), by comparing two (2), or only by
 * going through all ways to place the mines (3). Looks at nothing but the open cells and the number of mines.
 */
export function findSafe(data: MinesData, cells: string): Finding {
  const numbers = numbersOf(data);
  const mine = new Set<number>();
  const safe = new Set<number>();
  const mark = (list: readonly number[], to: Set<number>) => {
    const before = to.size;
    for (const c of list) to.add(c);
    return to.size > before;
  };
  let level: Level = 1;
  for (;;) {
    let clues = cluesOf(data, cells, numbers, mine, safe);
    let changed = false;
    for (const { cells: list, mines } of clues) {
      if (mines === 0) changed = mark(list, safe) || changed;
      else if (mines === list.length) changed = mark(list, mine) || changed;
    }
    if (safe.size > 0) return { safe: [...safe].sort((a, b) => a - b), level };
    if (changed) continue;
    // Two numbers: what one sees more than the other has the difference of the mines.
    clues = clues.map((c) => ({ ...c, cells: [...c.cells] }));
    for (const a of clues) {
      for (const b of clues) {
        if (a === b) continue;
        const only = b.cells.filter((c) => !a.cells.includes(c));
        if (only.length === 0) continue;
        const shared = b.cells.length - only.length;
        if (shared === 0) continue;
        // `a` puts at most min(a.mines, shared) mines into the shared part.
        if (b.mines - only.length === Math.min(a.mines, shared)) changed = mark(only, mine) || changed;
        if (shared === a.cells.length && a.mines === b.mines) changed = mark(only, safe) || changed;
      }
    }
    if (changed) {
      level = 2;
      if (safe.size > 0) return { safe: [...safe].sort((a, b) => a - b), level };
      continue;
    }
    const exact = compareAll(cells, clues, mine, mineCount(data));
    return Array.isArray(exact) ? { safe: exact, level: 3 } : exact;
  }
}

/** One group of clues that hang together: per number of mines, in which cells there is a mine in some way to place them. */
type Group = { cells: number[]; ways: Map<number, Set<number>> };

function compareAll(cells: string, clues: readonly Clue[], known: ReadonlySet<number>, total: number): number[] | "stuck" | "too-hard" {
  const groups: Group[] = [];
  const left = new Set(clues);
  let steps = 0;
  for (const first of clues) {
    if (!left.delete(first)) continue;
    const group = [first];
    const members = new Set(first.cells);
    for (let grown = true; grown; ) {
      grown = false;
      for (const clue of left) {
        if (!clue.cells.some((c) => members.has(c))) continue;
        left.delete(clue);
        group.push(clue);
        for (const c of clue.cells) members.add(c);
        grown = true;
      }
    }
    // Cells in the order of the clues, so contradictions show early.
    const order = [...members];
    const ways = new Map<number, Set<number>>();
    const value = new Map<number, boolean>();
    const fits = (clue: Clue) => {
      let mines = 0;
      let open = 0;
      for (const c of clue.cells) {
        const v = value.get(c);
        if (v === undefined) open++;
        else if (v) mines++;
      }
      return mines <= clue.mines && mines + open >= clue.mines;
    };
    const byCell = new Map(order.map((c) => [c, group.filter((clue) => clue.cells.includes(c))]));
    const go = (i: number, mines: number): boolean => {
      if (++steps > MAX_STEPS) return false;
      if (i === order.length) {
        const hits = ways.get(mines) ?? new Set();
        for (const [c, v] of value) if (v) hits.add(c);
        ways.set(mines, hits);
        return true;
      }
      const cell = order[i]!;
      for (const v of [false, true]) {
        value.set(cell, v);
        if (byCell.get(cell)!.every(fits) && !go(i + 1, mines + (v ? 1 : 0))) return false;
      }
      value.delete(cell);
      return true;
    };
    if (!go(0, 0)) return "too-hard";
    groups.push({ cells: order, ways });
  }

  // The number of all mines ties the groups and the cells no number sees together.
  const inGroups = new Set(groups.flatMap((g) => g.cells));
  const far = [...cells].flatMap((c, i) => (c !== "o" && !known.has(i) && !inGroups.has(i) ? [i] : []));
  const remaining = total - known.size;
  /** All sums the groups except one can have. */
  const sums = (except: number) => {
    let out = new Set([0]);
    for (const [i, g] of groups.entries()) if (i !== except) out = new Set([...out].flatMap((s) => [...g.ways.keys()].map((k) => s + k)));
    return out;
  };
  const safe: number[] = [];
  for (const [i, group] of groups.entries()) {
    const others = [...sums(i)];
    const possible = [...group.ways].filter(([k]) => others.some((s) => s + k <= remaining && s + k + far.length >= remaining));
    for (const c of group.cells) if (possible.every(([, hits]) => !hits.has(c))) safe.push(c);
  }
  if (far.length > 0 && [...sums(-1)].every((s) => s >= remaining || s + far.length < remaining)) safe.push(...far);
  return safe.length > 0 ? safe.sort((a, b) => a - b) : "stuck";
}

export type Analysis = { status: "solvable" | "stuck" | "too-hard"; level: Level; /** The cells that were reached, "o" = open. */ cells: string };

const analyses = new WeakMap<MinesData, Analysis>();

const done = (data: MinesData, cells: string) => [...cells].filter((c) => c !== "o").length === mineCount(data);

/** Whether the board can be cleared without guessing, and how hard that is; remembered per data object. */
export function analyze(data: MinesData): Analysis {
  let result = analyses.get(data);
  if (!result) analyses.set(data, (result = clear(data)));
  return result;
}

function clear(data: MinesData): Analysis {
  let { cells } = initState(data);
  let level: Level = 1;
  while (!done(data, cells)) {
    const found = findSafe(data, cells);
    if (typeof found === "string") return { status: found, level, cells };
    if (found.level > level) level = found.level;
    cells = spread(data, cells, found.safe);
  }
  return { status: "solvable", level, cells };
}

export function measure(data: MinesData): Level {
  return analyze(data).level;
}

/** Takes away flags in the way and opens one safe cell after the other. After a mine there is no way on (only undo). */
export function solve(data: MinesData, _limits: SolveLimits, from: MinesState = initState(data)): SolveResult<MinesMove> {
  if (isOver(from)) return { status: "unsolvable" };
  let cells = from.cells;
  const moves: MinesMove[] = [];
  while (!done(data, cells)) {
    const found = findSafe(data, cells.replaceAll("f", "."));
    if (typeof found === "string") return { status: found === "stuck" ? "unsolvable" : "aborted" };
    const cell = found.safe[0]!;
    if (cells[cell] === "f") moves.push({ cell, act: "flag" });
    moves.push({ cell, act: "open" });
    cells = spread(data, cells, [cell]);
  }
  return { status: "solved", moves };
}
