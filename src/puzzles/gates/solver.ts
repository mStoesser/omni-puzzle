import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, solutionsOf } from "./logic.ts";
import type { GatesData, GatesMove, GatesState } from "./logic.ts";

/** At most 256 settings, so all are tried; the one with the fewest switches to flip wins. */
export function solve(data: GatesData, _limits: SolveLimits, from: GatesState = initState(data)): SolveResult<GatesMove> {
  let best: GatesMove[] | null = null;
  for (const solution of solutionsOf(data)) {
    const moves = [...solution].flatMap((c, i) => (c === from.on[i] ? [] : [{ switch: i }]));
    if (!best || moves.length < best.length) best = moves;
  }
  return best ? { status: "solved", moves: best } : { status: "unsolvable" };
}

/** By the number of gates, how rare solutions are, and whether the wires stay dark. */
export function measure(data: GatesData): Level {
  const rare = Math.log2(2 ** data.switches / solutionsOf(data).length); // 1 = every second setting, 6 = one of 64
  const points = data.gates.length + rare + (data.dark ? 3 : 0);
  return points <= 6 ? 1 : points <= 12 ? 2 : 3;
}
