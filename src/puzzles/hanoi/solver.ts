import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { canMove, initState, place, topDisc } from "./logic.ts";
import type { HanoiData, HanoiMove, HanoiState, Position } from "./logic.ts";

/** Breadth-first search: the fewest moves. There are at most 4^7 = 16 384 positions, and each can be reached. */
export function solve(data: HanoiData, limits: SolveLimits, from: HanoiState = initState(data)): SolveResult<HanoiMove> {
  const came = new Map<Position, { discs: Position; move: HanoiMove } | null>([[from.discs, null]]);
  for (const discs of came.keys()) {
    if (discs === data.goal) {
      const moves: HanoiMove[] = [];
      for (let step = came.get(discs); step; step = came.get(step.discs)) moves.push(step.move);
      return { status: "solved", moves: moves.reverse() };
    }
    if (came.size > limits.maxNodes) return { status: "aborted" };
    for (let a = 0; a < data.pegs; a++) {
      for (let b = 0; b < data.pegs; b++) {
        if (!canMove(discs, a, b)) continue;
        const next = place(discs, topDisc(discs, a), b);
        if (!came.has(next)) came.set(next, { discs, move: { from: a, to: b } });
      }
    }
  }
  return { status: "unsolvable" };
}
