import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, isDone, pour } from "./logic.ts";
import type { WaterData, WaterMove, WaterState } from "./logic.ts";

/**
 * A lower bound for the moves still needed. A move joins at most two runs of one color, and in the end every full
 * glass is a single run. Besides, a color that is at the bottom of fewer glasses than it fills in the end has to be
 * poured into an empty glass, which joins nothing.
 */
export function lowerBound(glasses: readonly string[], size: number): number {
  let joins = 0;
  const need = new Map<string, number>(); // per color: portions / size − glasses with it at the bottom
  for (const glass of glasses) {
    for (let i = 0; i < glass.length; i++) {
      if (glass[i] !== glass[i - 1]) joins++;
      need.set(glass[i]!, (need.get(glass[i]!) ?? 0) + 1 / size);
    }
    if (glass) need.set(glass[0]!, (need.get(glass[0]!) ?? 0) - 1);
  }
  let empties = 0;
  let total = 0;
  for (const glass of glasses) total += glass.length;
  for (const n of need.values()) empties += Math.max(0, Math.round(n));
  return joins - total / size + empties;
}

/** Glasses are interchangeable, so their order does not matter for what is still possible. */
const keyOf = (glasses: readonly string[]) => [...glasses].sort().join("|");

type Node = { glasses: readonly string[]; cost: number; move: WaterMove | null; prev: Node | null };

/**
 * A* search: the fewest pours. The bound above never drops by more than one per move, so a state is final when it is
 * first taken out. States with the same total are taken newest first, which finds the end quickly.
 */
export function solve(data: WaterData, limits: SolveLimits, from: WaterState = initState(data)): SolveResult<WaterMove> {
  const { size } = data;
  const best = new Map<string, number>();
  const buckets: Node[][] = [];
  const put = (node: Node) => (buckets[node.cost + lowerBound(node.glasses, size)] ??= []).push(node);

  best.set(keyOf(from.glasses), 0);
  put({ glasses: from.glasses, cost: 0, move: null, prev: null });
  for (let total = 0; total < buckets.length; total++) {
    for (let node = buckets[total]?.pop(); node; node = buckets[total]!.pop()) {
      const { glasses, cost } = node;
      if (best.get(keyOf(glasses))! < cost) continue; // reached in fewer moves meanwhile
      if (glasses.every((g) => g === "" || isDone(g, size))) return { status: "solved", moves: movesTo(node) };
      for (const move of usefulMoves(glasses, size)) {
        const next = pour(glasses, move.from, move.to, size)!;
        const key = keyOf(next);
        if ((best.get(key) ?? Infinity) <= cost + 1) continue;
        if (!best.has(key) && best.size >= limits.maxNodes) return { status: "aborted" };
        best.set(key, cost + 1);
        put({ glasses: next, cost: cost + 1, move, prev: node });
      }
    }
  }
  return { status: "unsolvable" };
}

/** All pours except those that only rename glasses: a single color into an empty glass, or a second empty glass. */
function* usefulMoves(glasses: readonly string[], size: number): Iterable<WaterMove> {
  const firstEmpty = glasses.indexOf("");
  for (let from = 0; from < glasses.length; from++) {
    const a = glasses[from]!;
    if (a === "" || isDone(a, size)) continue;
    const top = a.at(-1)!;
    const single = [...a].every((c) => c === top);
    for (let to = 0; to < glasses.length; to++) {
      if (to === from) continue;
      const b = glasses[to]!;
      if (b === "" ? to === firstEmpty && !single : b.at(-1) === top && b.length < size) yield { from, to };
    }
  }
}

function movesTo(end: Node): WaterMove[] {
  const moves: WaterMove[] = [];
  for (let node: Node | null = end; node?.move; node = node.prev) moves.push(node.move);
  return moves.reverse();
}
