import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, islandsOf, linksOf, reached } from "./logic.ts";
import type { BridgesData, BridgesMove, BridgesState } from "./logic.ts";

const MAX_NODES = 3000;

/** Per link the fewest and the most bridges still possible. */
type Bounds = { lo: number[]; hi: number[] };

type Board = { data: BridgesData; islands: number[]; need: number[]; at: number[][] };

function boardOf(data: BridgesData): Board {
  const islands = islandsOf(data);
  const cells = data.rows.join("");
  const links = linksOf(data);
  return { data, islands, need: islands.map((p) => Number(cells[p])), at: islands.map((p) => links.flatMap((l, i) => (l.a === p || l.b === p ? [i] : []))) };
}

/** Narrows the bounds as far as single rules allow; false = contradiction. `whole`: all islands must hang together. */
function propagate(board: Board, { lo, hi }: Bounds, whole = true): boolean {
  const { data, islands, need, at } = board;
  const links = linksOf(data);
  for (let changed = true; changed; ) {
    changed = false;
    for (let n = 0; n < islands.length; n++) {
      let [min, max] = [0, 0];
      for (const i of at[n]!) {
        min += lo[i]!;
        max += hi[i]!;
      }
      if (need[n]! < min || need[n]! > max) return false;
      for (const i of at[n]!) {
        const [l, h] = [need[n]! - (max - hi[i]!), need[n]! - (min - lo[i]!)];
        if (l > lo[i]! || h < hi[i]!) {
          [min, max] = [min - lo[i]!, max - hi[i]!];
          lo[i] = Math.max(l, lo[i]!);
          hi[i] = Math.min(h, hi[i]!);
          if (lo[i]! > hi[i]!) return false;
          [min, max] = [min + lo[i]!, max + hi[i]!];
          changed = true;
        }
      }
    }
    links.forEach((l, i) => {
      if (lo[i]! > 0) {
        for (const c of l.crosses) {
          if (hi[c]! > 0) {
            hi[c] = 0;
            changed = true;
          }
        }
      }
    });
    if (lo.some((l, i) => l > hi[i]!)) return false;
  }
  if (!whole) return true;
  if (reached(data, (i) => hi[i]! > 0).size < islands.length) return false;
  // Islands that are finished but cut off from the rest: every group needs a link that may still get a bridge.
  const group = islands.map((_, n) => n);
  const root = (n: number): number => (group[n] === n ? n : root(group[n]!));
  const index = new Map(islands.map((p, n) => [p, n]));
  links.forEach((l, i) => {
    if (lo[i]! > 0) group[root(index.get(l.a)!)] = root(index.get(l.b)!);
  });
  const roots = new Set(islands.map((_, n) => root(n)));
  if (roots.size === 1) return true;
  const open = new Set<number>();
  links.forEach((l, i) => {
    const [a, b] = [root(index.get(l.a)!), root(index.get(l.b)!)];
    if (hi[i]! > 0 && a !== b) open.add(a).add(b);
  });
  return open.size === roots.size;
}

const copy = (b: Bounds): Bounds => ({ lo: [...b.lo], hi: [...b.hi] });
const decided = (b: Bounds) => b.lo.every((l, i) => l === b.hi[i]);
const all = (data: BridgesData): Bounds => ({ lo: linksOf(data).map(() => 0), hi: linksOf(data).map((l) => l.max) });

export type Analysis = { status: "unique" | "ambiguous" | "unsolvable" | "too-hard"; solutions: string[] };

const cache = new WeakMap<BridgesData, Analysis>();

/** Looks for up to two solutions. */
export function analyze(data: BridgesData): Analysis {
  const known = cache.get(data);
  if (known) return known;
  const board = boardOf(data);
  const solutions: string[] = [];
  let nodes = 0;
  const search = (bounds: Bounds): void => {
    if (solutions.length > 1 || ++nodes > MAX_NODES || !propagate(board, bounds)) return;
    if (decided(bounds)) {
      solutions.push(bounds.lo.join(""));
      return;
    }
    // The link with the fewest possibilities.
    let link = -1;
    bounds.lo.forEach((l, i) => {
      if (l < bounds.hi[i]! && (link < 0 || bounds.hi[i]! - l < bounds.hi[link]! - bounds.lo[link]!)) link = i;
    });
    for (let v = bounds.hi[link]!; v >= bounds.lo[link]!; v--) {
      const next = copy(bounds);
      next.lo[link] = next.hi[link] = v;
      search(next);
    }
  };
  search(all(data));
  const status = solutions.length > 1 ? "ambiguous" : nodes > MAX_NODES ? "too-hard" : solutions.length === 1 ? "unique" : "unsolvable";
  const result: Analysis = { status, solutions };
  cache.set(data, result);
  return result;
}

/** How often one has to try a bridge and see it fail or cut off a group; 0 = counting at single islands is enough. */
export const stepsOf = (data: BridgesData): number => {
  const board = boardOf(data);
  const bounds = all(data);
  if (!propagate(board, bounds, false) || decided(bounds)) return 0;
  let steps = 0;
  for (let changed = true; changed; ) {
    changed = false;
    for (let i = 0; i < bounds.lo.length; i++) {
      for (const end of ["lo", "hi"] as const) {
        if (bounds.lo[i] === bounds.hi[i]) continue;
        const test = copy(bounds);
        test.lo[i] = test.hi[i] = bounds[end][i]!;
        if (propagate(board, test)) continue;
        bounds[end][i]! += end === "lo" ? 1 : -1;
        propagate(board, bounds, false);
        steps++;
        changed = true;
      }
    }
  }
  return decided(bounds) ? steps : Infinity;
};

export function measure(data: BridgesData): Level {
  const steps = stepsOf(data);
  return steps === 0 ? 1 : steps <= 2 ? 2 : 3;
}

/** Wrong bridges away first, so nothing is in the way, then the missing ones. */
export function solve(data: BridgesData, _limits: SolveLimits, from: BridgesState = initState(data)): SolveResult<BridgesMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const goal = solutions[0];
  if (goal === undefined) return { status: "unsolvable" };
  const taps = linksOf(data).flatMap((l, link) => {
    const n = (Number(goal[link]) - Number(from.bridges[link]) + l.max + 1) % (l.max + 1);
    return Array.from({ length: n }, () => ({ link }));
  });
  const away = (m: BridgesMove) => goal[m.link] === "0";
  return { status: "solved", moves: [...taps.filter(away), ...taps.filter((m) => !away(m))] };
}
