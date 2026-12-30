import { applyDigit } from "../../core/digit-grid.ts";
import type { DigitMove, DigitState } from "../../core/digit-grid.ts";
import type { Op } from "../../core/digit-solver.ts";
import { analyze } from "./solver.ts";

// KenKen: every row and column holds every digit once. Thick lines enclose cages; "12+" means that the digits in the
// cage add up to 12. Within a cage a digit may repeat, just not in a row or column.

export type KenKenData = {
  /** One letter per cell: cells with the same letter form a cage. Letters in order of appearance: a, b, c … */
  cages: string[];
  /** Per cage its result, in the order of the letters: "12+", "2-", "24*", "3/"; a single cell has just its digit. */
  clues: string[];
  /** Editor only: the digits the results are worked out from. Never leaves the device. */
  solution?: string[];
};

export type KenKenState = DigitState;
export type KenKenMove = DigitMove;

export const LIMITS = { minSize: 3, maxSize: 7, maxCage: 5 } as const;
export const LETTERS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export type ProblemCode = "no-cage" | "unsolvable" | "ambiguous" | "too-hard";

export type Cage = { cells: number[]; op: Op | ""; target: number };

export function calculate(op: Op | "", digits: readonly number[]): number {
  if (op === "+") return digits.reduce((a, b) => a + b, 0);
  if (op === "*") return digits.reduce((a, b) => a * b, 1);
  if (op === "-") return Math.abs(digits[0]! - digits[1]!);
  return op === "/" ? Math.max(...digits) / Math.min(...digits) : digits[0]!;
}

export function cagesOf(data: KenKenData): Cage[] {
  const cells = data.cages.join("");
  return data.clues.map((clue, i) => ({
    cells: [...cells].flatMap((c, cell) => (c === LETTERS[i] ? [cell] : [])),
    op: (/\D$/.exec(clue)?.[0] ?? "") as Op | "",
    target: parseInt(clue, 10),
  }));
}

/** The cells that hang together with the first one. */
export function connectedPart(cells: readonly number[], n: number): number[] {
  const part = new Set(cells.slice(0, 1));
  for (const c of part) {
    for (const d of cells) if ((Math.abs(c - d) === n || (Math.abs(c - d) === 1 && Math.floor(c / n) === Math.floor(d / n))) && !part.has(d)) part.add(d);
  }
  return [...part];
}

/** Row and column of every cell, without the cell itself. */
export const peersOf = (cell: number, n: number) =>
  Array.from({ length: n * n }, (_, c) => c).filter((c) => c !== cell && (c % n === cell % n || Math.floor(c / n) === Math.floor(cell / n)));

export function findProblems(data: KenKenData): ProblemCode[] {
  if (data.clues.length === data.cages.length ** 2) return ["no-cage"];
  const { status } = analyze(data);
  return status === "unique" ? [] : [status];
}

export const createDefault = (): KenKenData => ({
  cages: ["abcc", "abcd", "aedd", "eeed"],
  clues: ["24*", "1-", "8+", "16*", "12*"],
});

const isSquare = (raw: unknown, n: number, allowed: RegExp): raw is string[] =>
  Array.isArray(raw) && raw.length === n && raw.every((r) => typeof r === "string" && r.length === n && allowed.test(r));

export function parseDraft(raw: unknown): KenKenData {
  const { cages, clues, solution } = (raw ?? {}) as Record<string, unknown>;
  const n = Array.isArray(cages) ? cages.length : 0;
  if (n < LIMITS.minSize || n > LIMITS.maxSize || !isSquare(cages, n, /^[a-zA-Z]*$/)) throw new Error("kenken: bad cages");
  const letters = [...new Set(cages.join(""))];
  if (letters.some((l, i) => l !== LETTERS[i]) || !Array.isArray(clues) || clues.length !== letters.length) throw new Error("kenken: bad letters");
  const data: KenKenData = { cages: [...cages], clues: clues.map(String) };
  cagesOf(data).forEach(({ cells, op, target }, i) => {
    const single = cells.length === 1;
    if (typeof clues[i] !== "string" || !/^[1-9]\d{0,4}[-+*/]?$/.test(clues[i]) && clues[i] !== "0-") throw new Error("kenken: bad clue");
    if (single !== (op === "") || (single && target > n) || ((op === "-" || op === "/") && cells.length !== 2)) throw new Error("kenken: clue does not fit");
    if (cells.length > LIMITS.maxCage || connectedPart(cells, n).length !== cells.length) throw new Error("kenken: bad cage");
  });
  if (isSquare(solution, n, new RegExp(`^[1-${n}]*$`)) && duplicates(solution.join(""), n).size === 0) data.solution = [...solution];
  return data;
}

export function validate(raw: unknown): KenKenData {
  const { cages, clues } = parseDraft(raw);
  const [problem] = findProblems({ cages, clues });
  if (problem) throw new Error(`kenken: ${problem}`);
  return { cages, clues };
}

export function initState(data: KenKenData): KenKenState {
  const count = data.cages.length ** 2;
  return { cells: ".".repeat(count), notes: Array<number>(count).fill(0) };
}

export function applyMove(data: KenKenData, state: KenKenState, move: KenKenMove): KenKenState | null {
  const n = data.cages.length;
  return applyDigit(state, move, { max: n, fixed: () => false, peers: (cell) => peersOf(cell, n) });
}

/** Cells whose digit appears again in the row or column. */
export function duplicates(cells: string, n: number): Set<number> {
  return new Set([...cells].flatMap((c, i) => (c !== "." && peersOf(i, n).some((p) => cells[p] === c) ? [i] : [])));
}

/** Duplicates and the cells of full cages with a wrong result. */
export function mistakes(data: KenKenData, cells: string): Set<number> {
  const out = duplicates(cells, data.cages.length);
  for (const cage of cagesOf(data)) {
    const digits = cage.cells.map((c) => cells[c]!);
    if (!digits.includes(".") && calculate(cage.op, digits.map(Number)) !== cage.target) for (const c of cage.cells) out.add(c);
  }
  return out;
}

export const isSolved = (data: KenKenData, { cells }: KenKenState) => !cells.includes(".") && mistakes(data, cells).size === 0;
