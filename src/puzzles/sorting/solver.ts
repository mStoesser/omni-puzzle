import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { goalOf, groupsOfTerms, initState, isLost, isSolved, membersOf, termsOf } from "./logic.ts";
import type { SortingData, SortingMove, SortingState } from "./logic.ts";

/** What is still missing, one after the other: the first is what a hint shows. */
export function solve(data: SortingData, _limits: SolveLimits, from: SortingState = initState(data)): SolveResult<SortingMove> {
  if (isLost(data, from)) return { status: "unsolvable" };
  if (isSolved(data, from)) return { status: "solved", moves: [] };
  const open = Array.from({ length: goalOf(data) }, (_, i) => i).filter((i) => !from.done.includes(i));
  if (data.mode === "groups") {
    const groups = groupsOfTerms(data.groups);
    return { status: "solved", moves: open.map((i) => ({ pick: [i, groups[i]!] })) };
  }
  // The last one follows by itself, see applyMove.
  const moves = open.slice(0, -1).map((i) => ({ pick: data.mode === "pairs" ? [i, i] : data.mode === "order" ? [i] : membersOf(data.groups, i) }));
  return { status: "solved", moves };
}

/** What one has to know, nobody can compute; more terms and hidden groups are harder. */
export function measure(data: SortingData): Level {
  if (data.mode === "hidden") return data.groups.length <= 3 ? 2 : 3;
  const [count, easy, medium] = data.mode === "groups" ? [termsOf(data.groups).length, 8, 16] : [goalOf(data), 5, 8];
  return count <= easy ? 1 : count <= medium ? 2 : 3;
}
