import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, spotsOf } from "./logic.ts";
import type { DifferencesData, DifferencesMove, DifferencesState } from "./logic.ts";

/** Taps on every spot not found yet, in their order. */
export function solve(data: DifferencesData, _limits: SolveLimits, state: DifferencesState = initState()): SolveResult<DifferencesMove> {
  return { status: "solved", moves: spotsOf(data).flatMap(({ x, y }, i) => (state.found.includes(i) ? [] : [{ x, y }])) };
}

/** Nobody can compute how well something is hidden; more to find simply takes longer. */
export function measure(data: DifferencesData): Level {
  const count = spotsOf(data).length;
  return count <= 5 ? 1 : count <= 8 ? 2 : 3;
}
