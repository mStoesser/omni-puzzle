import { bitsUpTo, digitSteps, orderOf, solveDigits } from "../../core/digit-solver.ts";
import type { DigitAnalysis, DigitPuzzle } from "../../core/digit-solver.ts";
import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { cagesOf, initState } from "./logic.ts";
import type { KenKenData, KenKenMove, KenKenState } from "./logic.ts";

function puzzleOf(data: KenKenData): DigitPuzzle {
  const n = data.cages.length;
  const range = [...Array(n).keys()];
  const start = Array<number>(n * n).fill(bitsUpTo(n));
  const groups: DigitPuzzle["groups"][number][] = [];
  for (const { cells, op, target } of cagesOf(data)) {
    if (op === "") start[cells[0]!] = 1 << target;
    else groups.push({ cells, op, target });
  }
  const rows = range.map((y) => range.map((x) => y * n + x));
  const columns = range.map((x) => range.map((y) => y * n + x));
  return { max: n, start, units: [...rows, ...columns].map((cells) => ({ cells, full: true })), groups };
}

const cache = new WeakMap<KenKenData, DigitAnalysis>();

/** Whether there is exactly one solution; remembered per data object. */
export function analyze(data: KenKenData): DigitAnalysis {
  let result = cache.get(data);
  if (!result) cache.set(data, (result = solveDigits(puzzleOf(data))));
  return result;
}

export const stepsOf = (data: KenKenData) => digitSteps(puzzleOf(data));

/** By size and by how often one has to try a digit. */
export function measure(data: KenKenData): Level {
  const steps = stepsOf(data);
  if (steps === 0) return data.cages.length <= 4 ? 1 : 2;
  return steps <= 2 && data.cages.length <= 5 ? 2 : 3;
}

/** The digits still to enter, wrong ones first, then in an order a player could find. */
export function solve(data: KenKenData, _limits: SolveLimits, from: KenKenState = initState(data)): SolveResult<KenKenMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const goal = solutions[0];
  if (goal === undefined) return { status: "unsolvable" };
  const wrong = [...from.cells].flatMap((c, i) => (c !== "." && c !== goal[i] ? [i] : []));
  const known = [...from.cells].map((c, i) => (c === "." ? c : goal[i]!)).join("");
  return { status: "solved", moves: [...wrong, ...orderOf(puzzleOf(data), known, goal)].map((cell) => ({ cell, digit: Number(goal[cell]) })) };
}
