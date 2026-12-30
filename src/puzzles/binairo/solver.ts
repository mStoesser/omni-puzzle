import type { Level } from "../../core/difficulty.ts";
import type { Random } from "../../core/random.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, isGiven, linesOf } from "./logic.ts";
import type { BinairoData, BinairoMove, BinairoState } from "./logic.ts";

const allLines = new Map<number, string[]>();

/** Every way to fill one line: half and half, never three alike in a row. */
function fillings(n: number): string[] {
  let list = allLines.get(n);
  if (!list) {
    list = [""];
    for (let i = 0; i < n; i++) list = list.flatMap((s) => ["0", "1"].map((c) => s + c).filter((t) => !/000$|111$/.test(t) && [...t].filter((c) => c === t.at(-1)).length <= n / 2));
    allLines.set(n, list);
  }
  return list;
}

const other = (sign: string) => (sign === "0" ? "1" : "0");

type Step = { cell: number; sign: string };

/** What follows at a glance: beside a pair, between two alike, or the rest of a line with all of one sign. Null = broken. */
function simple(cells: readonly string[], lines: readonly number[][], n: number): Step | null {
  for (const line of lines) {
    for (let i = 0; i + 2 < n; i++) {
      const [a, b, c] = [line[i]!, line[i + 1]!, line[i + 2]!];
      for (const [x, y, open] of [[a, b, c], [b, c, a], [a, c, b]] as const) {
        if (cells[open] === "." && cells[x] !== "." && cells[x] === cells[y]) return { cell: open, sign: other(cells[x]!) };
      }
    }
    for (const sign of "01") {
      if (line.filter((c) => cells[c] === sign).length !== n / 2) continue;
      const cell = line.find((c) => cells[c] === ".");
      if (cell !== undefined) return { cell, sign: other(sign) };
    }
  }
  return null;
}

/** The ways to fill a line that fit what is there and repeat no other full line. */
function ways(cells: readonly string[], lines: readonly number[][], index: number, n: number): string[] {
  const line = lines[index]!;
  const siblings = index < n ? lines.slice(0, n) : lines.slice(n);
  const taken = new Set(siblings.filter((l) => l !== line).map((l) => l.map((c) => cells[c]).join("")));
  return fillings(n).filter((way) => !taken.has(way) && line.every((c, i) => cells[c] === "." || cells[c] === way[i]));
}

/** A cell that is the same in all ways to fill its line; "broken" if a line has none. */
function deep(cells: readonly string[], lines: readonly number[][], n: number): Step | "broken" | null {
  let found: Step | null = null;
  for (const [index, line] of lines.entries()) {
    const list = ways(cells, lines, index, n);
    if (list.length === 0) return "broken";
    if (found) continue;
    for (const [i, cell] of line.entries()) if (cells[cell] === "." && list.every((way) => way[i] === list[0]![i])) found = { cell, sign: list[0]![i]! };
  }
  return found;
}

/** Conclusions until nothing follows any more; `steps` collects them. False = the board is broken. */
function settle(cells: string[], lines: readonly number[][], n: number, steps?: Step[]): { ok: boolean; hard: boolean } {
  let hard = false;
  for (;;) {
    let step: Step | "broken" | null = simple(cells, lines, n);
    if (!step) {
      step = deep(cells, lines, n);
      if (step === "broken") return { ok: false, hard };
      if (!step) return { ok: true, hard };
      hard = true;
    }
    cells[step.cell] = step.sign;
    steps?.push(step);
  }
}

/** Guesses before the search gives up; the same in editor, app and server. */
const MAX_GUESSES = 400;

type Search = { solutions: string[]; complete: boolean; level: Level };

/** Up to `max` solutions of a board; with `random` the guesses are in random order. */
export function search(start: string, n: number, max: number, random?: Random): Search {
  const lines = linesOf(n);
  const solutions: string[] = [];
  let guesses = 0;
  let level: Level = 1;
  const go = (cells: string[]): boolean => {
    const { ok, hard } = settle(cells, lines, n);
    if (!ok) return true;
    if (hard && level === 1) level = 2;
    if (!cells.includes(".")) {
      solutions.push(cells.join(""));
      return solutions.length < max;
    }
    level = 3;
    if (++guesses > MAX_GUESSES) return false;
    // In the line with the fewest open cells, where a guess has the most consequences.
    const open = lines.map((line) => line.filter((c) => cells[c] === ".")).filter((l) => l.length > 0).sort((a, b) => a.length - b.length);
    const cell = random ? open[Math.floor(random() * open.length)]![0]! : open[0]![0]!;
    const signs = random && random() < 0.5 ? ["1", "0"] : ["0", "1"];
    for (const sign of signs) {
      const next = [...cells];
      next[cell] = sign;
      if (!go(next)) return false;
    }
    return true;
  };
  const complete = go([...start]);
  return { solutions, complete: complete || solutions.length >= max, level };
}

export type Analysis = { status: "unique" | "multiple" | "none" | "too-hard"; solutions: readonly string[]; level: Level };

const analyses = new WeakMap<BinairoData, Analysis>();

/** Whether the givens have exactly one solution (they must not contradict each other); remembered per data object. */
export function analyze(data: BinairoData): Analysis {
  let result = analyses.get(data);
  if (!result) {
    const { solutions, complete, level } = search(data.rows.join(""), data.rows.length, 2);
    result = { status: !complete ? "too-hard" : solutions.length === 0 ? "none" : solutions.length === 1 ? "unique" : "multiple", solutions, level };
    analyses.set(data, result);
  }
  return result;
}

/** Easy: one look at neighbors and numbers is enough; medium: compare the ways to fill a line; hard: beyond that. */
export function measure(data: BinairoData): Level {
  return analyze(data).level;
}

/** The signs still to enter, wrong ones first, then in an order a person could find: the first is what a hint shows. */
export function solve(data: BinairoData, _limits: SolveLimits, from: BinairoState = initState(data)): SolveResult<BinairoMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const solution = solutions[0];
  if (solution === undefined) return { status: "unsolvable" };
  const n = data.rows.length;
  const cells = [...from.cells];
  const moves: BinairoMove[] = [];
  const enter = (cell: number) => {
    cells[cell] = solution[cell]!;
    moves.push({ cell, sign: solution[cell] as "0" | "1" });
  };
  for (const [cell, c] of cells.entries()) if (c !== "." && c !== solution[cell] && !isGiven(data, cell)) enter(cell);
  const lines = linesOf(n);
  while (cells.includes(".")) {
    const steps: Step[] = [];
    settle([...cells], lines, n, steps);
    for (const step of steps) enter(step.cell);
    // Where conclusions end, the solution helps.
    if (cells.includes(".")) enter(cells.indexOf("."));
  }
  return { status: "solved", moves };
}
