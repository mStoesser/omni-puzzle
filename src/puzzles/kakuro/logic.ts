import { applyDigit } from "../../core/digit-grid.ts";
import type { DigitMove, DigitState } from "../../core/digit-grid.ts";
import { analyze } from "./solver.ts";

// Kakuro: a crossword with digits. Every run of white cells adds up to the sum in front of it and holds no digit twice.

export type KakuroData = {
  /** "#" = black, "." = white, "1"–"9" = white with the digit shown. The first row and column are black. */
  rows: string[];
  /** Sums of the runs (two cells or more) from left to right, in reading order of their first cells. */
  across: number[];
  /** Sums of the runs from top to bottom, in the same order. */
  down: number[];
  /** Editor only: the digits the sums are worked out from ("#" on black). Never leaves the device. */
  solution?: string[];
};

export type KakuroState = DigitState;
export type KakuroMove = DigitMove;

/** Width and height with the black border. */
export const LIMITS = { minSize: 4, maxSize: 9 } as const;

export type ProblemCode = "no-cells" | "lonely" | "unsolvable" | "ambiguous" | "too-hard";

/** `clue`: the black cell in front, where the sum is written. */
export type Run = { cells: number[]; down: boolean; clue: number };

type Grid = { rows: readonly string[] };

export const widthOf = (data: Grid) => data.rows[0]!.length;

const runLists = new Map<string, readonly Run[]>();

/** All runs of two cells or more: first the ones across, then the ones down. */
export function runsOf(data: Grid): readonly Run[] {
  const w = widthOf(data);
  const cells = data.rows.join("");
  const key = `${w}:${cells.replace(/[1-9]/g, ".")}`;
  const known = runLists.get(key);
  if (known) return known;
  const white = (c: number) => c < cells.length && cells[c] !== "#";
  const runs: Run[] = [];
  for (const down of [false, true]) {
    const step = down ? w : 1;
    for (let c = 0; c < cells.length; c++) {
      if (!white(c) || white(c - step)) continue;
      const list = [c];
      while (white(list.at(-1)! + step) && (down || (list.at(-1)! + 1) % w !== 0)) list.push(list.at(-1)! + step);
      if (list.length > 1) runs.push({ cells: list, down, clue: c - step });
    }
  }
  if (runLists.size > 200) runLists.clear();
  runLists.set(key, runs);
  return runs;
}

/** The sum of every run, in the order of runsOf. */
export const sumsOf = (data: KakuroData) => [...data.across, ...data.down];

/** Cells in the same runs, without the cell itself. */
export const peersOf = (data: Grid, cell: number) => [...new Set(runsOf(data).filter((r) => r.cells.includes(cell)).flatMap((r) => r.cells))].filter((c) => c !== cell);

export function findProblems(data: KakuroData): ProblemCode[] {
  const cells = data.rows.join("");
  if (!cells.includes(".")) return ["no-cells"];
  const covered = new Set(runsOf(data).flatMap((r) => r.cells));
  if ([...cells].some((c, i) => c !== "#" && !covered.has(i))) return ["lonely"];
  const { status } = analyze(data);
  return status === "unique" ? [] : [status];
}

export const createDefault = (): KakuroData => ({
  rows: [
    "#####",
    "##...",
    "##...",
    "#...#",
    "#...#",
  ],
  across: [19, 13, 6, 13],
  down: [17, 18, 4, 12],
});

export function parseDraft(raw: unknown): KakuroData {
  const { rows, across, down, solution } = (raw ?? {}) as Record<string, unknown>;
  const { minSize, maxSize } = LIMITS;
  const grid = (v: unknown, allowed: RegExp): v is string[] => {
    if (!Array.isArray(v) || v.length < minSize || v.length > maxSize) return false;
    const width = typeof v[0] === "string" ? v[0].length : 0;
    return width >= minSize && width <= maxSize && v.every((r, y) => typeof r === "string" && r.length === width && allowed.test(r) && (y > 0 || /^#*$/.test(r)));
  };
  if (!grid(rows, /^#[#.1-9]*$/)) throw new Error("kakuro: bad rows");
  const sums = (v: unknown, vertical: boolean): v is number[] =>
    Array.isArray(v) && v.length === runsOf({ rows }).filter((r) => r.down === vertical).length && v.every((s) => Number.isInteger(s) && s > 0 && s <= 45);
  if (!sums(across, false) || !sums(down, true)) throw new Error("kakuro: bad sums");
  const data: KakuroData = { rows: [...rows], across: [...across], down: [...down] };
  const fits = (s: string[]) => s.length === rows.length && s.every((r, y) => r.length === rows[y]!.length && [...r].every((c, x) => (c === "#") === (rows[y]![x] === "#")));
  if (grid(solution, /^#[#1-9]*$/) && fits(solution)) data.solution = [...solution];
  return data;
}

export function validate(raw: unknown): KakuroData {
  const { rows, across, down } = parseDraft(raw);
  const data = { rows, across, down };
  const [problem] = findProblems(data);
  if (problem) throw new Error(`kakuro: ${problem}`);
  return data;
}

export function initState(data: KakuroData): KakuroState {
  const cells = data.rows.join("");
  return { cells, notes: Array<number>(cells.length).fill(0) };
}

export const isGiven = (data: Grid, cell: number) => data.rows.join("")[cell] !== ".";

export const applyMove = (data: KakuroData, state: KakuroState, move: KakuroMove): KakuroState | null =>
  applyDigit(state, move, { max: 9, fixed: (cell) => isGiven(data, cell), peers: (cell) => peersOf(data, cell) });

/** Digits that appear twice in a run, and all cells of a full run with a wrong sum. */
export function mistakes(data: KakuroData, cells: string): Set<number> {
  const out = new Set<number>();
  const sums = sumsOf(data);
  runsOf(data).forEach((run, i) => {
    const digits = run.cells.map((c) => cells[c]!);
    digits.forEach((d, k) => {
      if (d !== "." && digits.indexOf(d) !== digits.lastIndexOf(d)) out.add(run.cells[k]!);
    });
    if (!digits.includes(".") && digits.reduce((a, d) => a + Number(d), 0) !== sums[i]) for (const c of run.cells) out.add(c);
  });
  return out;
}

export const isSolved = (data: KakuroData, { cells }: KakuroState) => !cells.includes(".") && mistakes(data, cells).size === 0;
