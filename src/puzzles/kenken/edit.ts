import type { Op } from "../../core/digit-solver.ts";
import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LETTERS, LIMITS, cagesOf, calculate, connectedPart } from "./logic.ts";
import type { KenKenData } from "./logic.ts";
import { analyze } from "./solver.ts";

type Area = { cells: number[]; op: Op | "" };

/** A random Latin square: a regular one with rows, columns and digits shuffled. */
export function randomSquare(n: number, random: Random): string {
  const [rows, columns, digits] = [0, 1, 2].map(() => shuffled(Array(n).keys(), random)) as [number[], number[], number[]];
  return rows.flatMap((y) => columns.map((x) => digits[(x + y) % n]! + 1)).join("");
}

/** The digits behind the results: from the draft, or the solution of a finished puzzle. */
export const solutionOf = (data: KenKenData): string => data.solution?.join("") ?? analyze(data).solutions[0] ?? randomSquare(data.cages.length, Math.random);

const possible = (op: Op | "", digits: readonly number[]): boolean => {
  if (digits.length === 1) return op === "";
  return op === "+" || op === "*" || (digits.length === 2 && (op === "-" || (op === "/" && Number.isInteger(calculate("/", digits)))));
};

/** The data for these cages: letters in order, results worked out; an operation that does not fit becomes a sum. */
function build(n: number, solution: string, areas: readonly Area[]): KenKenData {
  const sorted = areas.map((a) => ({ ...a, cells: [...a.cells].sort((x, y) => x - y) })).sort((a, b) => a.cells[0]! - b.cells[0]!);
  const cells = new Array<string>(n * n);
  const clues = sorted.map(({ cells: list, op }, i) => {
    for (const c of list) cells[c] = LETTERS[i]!;
    const digits = list.map((c) => Number(solution[c]));
    const fits = possible(op, digits) ? op : digits.length === 1 ? "" : "+";
    return `${calculate(fits, digits)}${fits}`;
  });
  const rows = (s: string) => Array.from({ length: n }, (_, y) => s.slice(y * n, (y + 1) * n));
  return { cages: rows(cells.join("")), clues, solution: rows(solution) };
}

const areasOf = (data: KenKenData): Area[] => cagesOf(data).map(({ cells, op }) => ({ cells, op }));

/** Takes cells out of their cages; what is left of a cage may fall into parts. */
function without(areas: readonly Area[], taken: ReadonlySet<number>, n: number): Area[] {
  return areas.flatMap((area) => {
    if (!area.cells.some((c) => taken.has(c))) return [area];
    const parts: Area[] = [];
    for (let rest = area.cells.filter((c) => !taken.has(c)); rest.length > 0; ) {
      const part = connectedPart(rest, n);
      parts.push({ cells: part, op: area.op });
      rest = rest.filter((c) => !part.includes(c));
    }
    return parts;
  });
}

/** Makes a cell a cage of its own. Same object if it is one. */
export function startCage(data: KenKenData, cell: number): KenKenData {
  const areas = areasOf(data);
  if (areas.some((a) => a.cells.length === 1 && a.cells[0] === cell)) return data;
  return build(data.cages.length, solutionOf(data), [...without(areas, new Set([cell]), data.cages.length), { cells: [cell], op: "" }]);
}

/** Adds a neighboring cell to the cage of `to`. Same object if that is not possible. */
export function joinCage(data: KenKenData, to: number, cell: number): KenKenData {
  const n = data.cages.length;
  const areas = areasOf(data);
  const cage = areas.find((a) => a.cells.includes(to))!;
  const cells = [...cage.cells, cell];
  if (cage.cells.includes(cell) || cells.length > LIMITS.maxCage || connectedPart(cells, n).length !== cells.length) return data;
  const others = without(areas.filter((a) => a !== cage), new Set([cell]), n);
  return build(n, solutionOf(data), [...others, { cells, op: cage.op === "" || cage.cells.length === 2 ? "+" : cage.op }]);
}

/** Another operation for the cage of a cell. Same object if it does not fit its digits. */
export function setOp(data: KenKenData, cell: number, op: Op): KenKenData {
  const solution = solutionOf(data);
  const areas = areasOf(data);
  const cage = areas.find((a) => a.cells.includes(cell))!;
  if (cage.op === op || cage.cells.length === 1 || !possible(op, cage.cells.map((c) => Number(solution[c])))) return data;
  return build(data.cages.length, solution, areas.map((a) => (a === cage ? { ...a, op } : a)));
}

/** The same cages with other digits. */
export const shuffleDigits = (data: KenKenData, random: Random): KenKenData => build(data.cages.length, randomSquare(data.cages.length, random), areasOf(data));

/** Takes cells out of their cages until there is only one solution: a single cell shows its digit. */
export function complete(data: KenKenData): KenKenData {
  let next = data;
  for (;;) {
    const { status, solutions } = analyze(next);
    if (status === "unique") return next;
    const solution = solutionOf(next);
    const cages = cagesOf(next).filter((c) => c.cells.length > 1);
    const other = solutions.find((s) => s !== solution);
    // Where another solution differs, in the largest cage; without one, just anywhere.
    const cell = cages.flatMap((c) => c.cells.map((p) => ({ p, size: c.cells.length }))).filter(({ p }) => !other || other[p] !== solution[p]).sort((a, b) => b.size - a.size)[0];
    if (!cell) return next;
    next = startCage(next, cell.p);
  }
}

const SIZES = [1, 2, 2, 3, 3, 3, 4, 4] as const;

function randomAreas(n: number, solution: string, random: Random): Area[] {
  const free = new Set(Array(n * n).keys());
  const areas: Area[] = [];
  for (const first of shuffled([...free], random)) {
    if (!free.has(first)) continue;
    const cells = [first];
    free.delete(first);
    for (const size = pick(SIZES, random); cells.length < size; ) {
      const near = [...free].filter((c) => connectedPart([c, ...cells], n).length === cells.length + 1);
      if (near.length === 0) break;
      const next = pick(near, random);
      cells.push(next);
      free.delete(next);
    }
    const digits = cells.map((c) => Number(solution[c]));
    // Ratios and differences are rarer to find and more fun, so they count double.
    const ops = (["/", "/", "-", "-", "*", "+"] as const).filter((op) => possible(op, digits));
    areas.push({ cells, op: cells.length === 1 ? "" : pick(ops, random) });
  }
  return areas;
}

/** A random board of this size with exactly one solution. */
export function randomize(n: number, random: Random): KenKenData {
  let last: KenKenData | null = null;
  for (let i = 0; i < 30; i++) {
    const solution = randomSquare(n, random);
    last = build(n, solution, randomAreas(n, solution, random));
    if (analyze(last).status === "unique") return last;
  }
  return complete(last!);
}

/** An empty board: every cell shows its digit until cages are drawn. */
export function emptyBoard(n: number, random: Random): KenKenData {
  return build(n, randomSquare(n, random), Array.from({ length: n * n }, (_, c) => ({ cells: [c], op: "" as const })));
}
