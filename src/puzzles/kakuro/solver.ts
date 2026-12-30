import { bitsUpTo, countBits, digitSteps, orderOf, possibleDigits, solveDigits } from "../../core/digit-solver.ts";
import type { DigitAnalysis, DigitPuzzle } from "../../core/digit-solver.ts";
import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, runsOf, sumsOf } from "./logic.ts";
import type { KakuroData, KakuroMove, KakuroState } from "./logic.ts";

function puzzleOf(data: KakuroData): DigitPuzzle {
  const runs = runsOf(data);
  const sums = sumsOf(data);
  return {
    max: 9,
    start: [...data.rows.join("")].map((c) => (c === "#" ? 0 : c === "." ? bitsUpTo(9) : 1 << Number(c))),
    units: runs.map(({ cells }) => ({ cells, full: false })),
    groups: runs.map(({ cells }, i) => ({ cells, op: "+", target: sums[i]! })),
  };
}

const cache = new WeakMap<KakuroData, DigitAnalysis>();

/** Whether there is exactly one solution; remembered per data object. Solutions have "." on black cells. */
export function analyze(data: KakuroData): DigitAnalysis {
  let result = cache.get(data);
  if (!result) cache.set(data, (result = solveDigits(puzzleOf(data), 300)));
  return result;
}

/** How many digits are still possible per cell without trying anything, beyond the right one. */
export const openDigits = (data: KakuroData): number[] => (possibleDigits(puzzleOf(data)) ?? []).map((bits) => Math.max(0, countBits(bits) - 1));

export const stepsOf = (data: KakuroData) => digitSteps(puzzleOf(data));

/** By the number of open cells; one step more if one has to try a digit somewhere. */
export function measure(data: KakuroData): Level {
  const open = data.rows.join("").replace(/[^.]/g, "").length;
  const level = open <= 14 ? 1 : open <= 32 ? 2 : 3;
  return stepsOf(data) === 0 || level === 3 ? level : level === 1 ? 2 : 3;
}

/** The digits still to enter, wrong ones first, then in an order a player could find. */
export function solve(data: KakuroData, _limits: SolveLimits, from: KakuroState = initState(data)): SolveResult<KakuroMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const goal = solutions[0];
  if (goal === undefined) return { status: "unsolvable" };
  const wrong = [...from.cells].flatMap((c, i) => (c !== "#" && c !== "." && c !== goal[i] ? [i] : []));
  const known = [...from.cells].map((c, i) => (c === "." || c === "#" ? "." : goal[i]!)).join("");
  return { status: "solved", moves: [...wrong, ...orderOf(puzzleOf(data), known, goal)].map((cell) => ({ cell, digit: Number(goal[cell]) })) };
}
