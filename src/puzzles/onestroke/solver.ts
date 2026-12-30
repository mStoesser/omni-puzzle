import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { drawn, lineTo, usedPoints } from "./logic.ts";
import type { OneStrokeData, OneStrokeMove, OneStrokeState } from "./logic.ts";

// Without one-way streets, Euler's rule decides at once: a connected rest can be finished from here if no point or
// exactly two points (one of them here) have an odd number of lines. With one-way streets that is only necessary, so
// the search may have to turn back.

const MAX_NODES = 20_000;

type Budget = { left: number };

/** Could the lines that are left be drawn from here? Necessary; without one-way streets also sufficient. */
function possible(data: OneStrokeData, used: ReadonlySet<number>, at: number): boolean {
  const points = data.width * data.height;
  const free = new Array<number>(points).fill(0); // lines in both directions
  const out = new Array<number>(points).fill(0); // one-way streets: leaving minus arriving
  const near: number[][] = Array.from({ length: points }, () => []);
  let rest = 0;
  data.lines.forEach(([a, b, oneWay], i) => {
    if (used.has(i)) return;
    rest++;
    near[a]!.push(b);
    near[b]!.push(a);
    if (oneWay) {
      out[a]!++;
      out[b]!--;
    } else {
      free[a]!++;
      free[b]!++;
    }
  });
  if (rest === 0) return true;
  const seen = new Set([at]);
  for (const p of seen) for (const n of near[p]!) seen.add(n);
  let ends = 0;
  for (let p = 0; p < points; p++) {
    if (near[p]!.length === 0) continue;
    if (!seen.has(p)) return false;
    const odd = near[p]!.length % 2 === 1;
    if (odd && p !== at && ++ends > 1) return false;
    // The surplus of one-way streets must be made up by the free lines, the beginning and the end.
    if (Math.abs(out[p]! - (p === at ? 1 : 0)) > free[p]! + 1) return false;
  }
  return near[at]!.length > 0 && (near[at]!.length % 2 === 1) === (ends === 1);
}

/** The rest of the way from the end of `path`; null = none, "aborted" = budget used up. */
function finish(data: OneStrokeData, path: readonly number[], budget: Budget): number[] | null | "aborted" {
  const used = new Set(drawn(data, path));
  const way: number[] = [];
  const dead = new Set<string>();
  const go = (at: number): boolean | "aborted" => {
    if (used.size === data.lines.length) return true;
    if (--budget.left < 0) return "aborted";
    if (!possible(data, used, at)) return false;
    const key = `${at}:${data.lines.map((_, i) => (used.has(i) ? 1 : 0)).join("")}`;
    if (dead.has(key)) return false;
    for (const [i, [a, b, oneWay]] of data.lines.entries()) {
      if (used.has(i) || (a !== at && (b !== at || oneWay))) continue;
      const to = a === at ? b : a;
      used.add(i);
      way.push(to);
      const result = go(to);
      if (result !== false) return result;
      way.pop();
      used.delete(i);
    }
    dead.add(key);
    return false;
  };
  const result = go(path.at(-1)!);
  return result === "aborted" ? result : result ? way : null;
}

/** All points the drawing can begin at, or why there are none. */
export function analyze(data: OneStrokeData): { status: "solvable" | "unsolvable" | "too-hard"; starts: number[] } {
  const budget = { left: MAX_NODES };
  const starts: number[] = [];
  for (const p of [...usedPoints(data)].sort((a, b) => a - b)) {
    const way = finish(data, [p], budget);
    if (way === "aborted") return { status: "too-hard", starts };
    if (way) starts.push(p);
  }
  return { status: starts.length > 0 ? "solvable" : "unsolvable", starts };
}

/** Takes back as few lines as possible, then draws the rest. */
export function solve(data: OneStrokeData, limits: SolveLimits, from: OneStrokeState = { path: [] }): SolveResult<OneStrokeMove> {
  const budget = { left: Math.min(MAX_NODES, limits.maxNodes) };
  for (let keep = from.path.length; keep > 0; keep--) {
    const way = finish(data, from.path.slice(0, keep), budget);
    if (way === "aborted") return { status: "aborted" };
    if (way) return { status: "solved", moves: [...from.path.slice(keep - 1, -1).reverse(), ...way].map((to) => ({ to })) };
  }
  // The beginning was wrong: back to it and begin elsewhere; a neighbor would be drawn to, so take it away first.
  const first = from.path[0];
  const back = from.path.slice(0, -1).reverse();
  for (const p of [...usedPoints(data)].sort((a, b) => a - b)) {
    const way = finish(data, [p], budget);
    if (way === "aborted") return { status: "aborted" };
    if (way) return { status: "solved", moves: [...back, ...(first !== undefined && lineTo(data, first, p) >= 0 ? [first] : []), p, ...way].map((to) => ({ to })) };
  }
  return { status: "unsolvable" };
}

/** More lines are harder to keep in view; one-way streets and few beginnings need thinking ahead. */
export function measure(data: OneStrokeData): Level {
  const size = data.lines.length + 2 * data.lines.filter((l) => l[2]).length;
  return size <= 12 ? 1 : size <= 20 ? 2 : 3;
}
