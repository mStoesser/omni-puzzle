import { bitsUpTo, digitOf } from "../../core/digit-solver.ts";
import { pick } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, findProblems, peersOf, runsOf, widthOf } from "./logic.ts";
import type { KakuroData } from "./logic.ts";
import { analyze, openDigits } from "./solver.ts";

const rowsOf = (cells: string, w: number) => Array.from({ length: cells.length / w }, (_, y) => cells.slice(y * w, (y + 1) * w));

/** The digits behind the sums: from the draft, or the solution of a finished puzzle ("#" on black). */
export function solutionOf(data: KakuroData): string {
  if (data.solution) return data.solution.join("");
  const found = analyze(data).solutions[0];
  const cells = data.rows.join("");
  return found ? [...found].map((c, i) => (cells[i] === "#" ? "#" : c)).join("") : (fill(data.rows, "", Math.random) ?? cells);
}

/** Shuffled, but small and large digits tend to come first: their sums leave fewer possibilities. */
const byExtremes = (digits: readonly number[], random: Random) => digits.map((d) => ({ d, key: Math.abs(d - 5) + random() * 4 })).sort((a, b) => b.key - a.key).map(({ d }) => d);

/** Digits for all white cells, none twice in a run. Keeps those of `old` where possible. */
function fill(rows: readonly string[], old: string, random: Random): string | null {
  const grid = { rows };
  const cells = [...rows.join("")];
  const peers = cells.map((c, i) => (c === "#" ? [] : peersOf(grid, i)));
  const out: string[] = cells.map((c) => (c === "#" ? "#" : "."));
  const allowed = (i: number) => peers[i]!.reduce((bits, p) => (out[p] === "." ? bits : bits & ~(1 << Number(out[p]))), bitsUpTo(9));
  // Old digits first, where they do not clash.
  cells.forEach((c, i) => {
    if (c !== "#" && /[1-9]/.test(old[i] ?? "") && (allowed(i) & (1 << Number(old[i]))) !== 0) out[i] = old[i]!;
  });
  let steps = 0;
  const go = (): boolean => {
    if (++steps > 3000) return false;
    let best = -1;
    let few: number[] = [];
    out.forEach((c, i) => {
      if (c !== ".") return;
      const digits: number[] = [];
      for (let b = allowed(i); b !== 0; b &= b - 1) digits.push(digitOf(b & -b));
      if (best < 0 || digits.length < few.length) [best, few] = [i, digits];
    });
    if (best < 0) return true;
    for (const d of byExtremes(few, random)) {
      out[best] = String(d);
      if (go()) return true;
    }
    out[best] = ".";
    return false;
  };
  if (go()) return out.join("");
  return old === "" ? null : fill(rows, "", random);
}

/** The data for these cells: sums worked out from the solution, given digits taken from it. */
function build(rows: readonly string[], solution: string): KakuroData {
  const w = rows[0]!.length;
  const cells = [...rows.join("")].map((c, i) => (c === "#" || c === "." ? c : solution[i]!)).join("");
  const sums = (down: boolean) => runsOf({ rows }).filter((r) => r.down === down).map((r) => r.cells.reduce((sum, c) => sum + Number(solution[c]), 0));
  return { rows: rowsOf(cells, w), across: sums(false), down: sums(true), solution: rowsOf(solution, w) };
}

const setAt = (rows: readonly string[], changes: ReadonlyMap<number, string>) => {
  const w = rows[0]!.length;
  return rows.map((row, y) => [...row].map((c, x) => changes.get(y * w + x) ?? c).join(""));
};

/** Paints cells black or white; the border stays black. Same object if nothing changes. */
export function paint(data: KakuroData, cells: readonly { x: number; y: number }[], tool: "#" | ".", random: Random): KakuroData {
  const w = widthOf(data);
  const changes = new Map<number, string>();
  for (const { x, y } of cells) {
    const old = data.rows[y]?.[x];
    if (old !== undefined && x > 0 && y > 0 && (old === "#") !== (tool === "#")) changes.set(y * w + x, tool);
  }
  if (changes.size === 0) return data;
  const rows = setAt(data.rows, changes);
  const solution = fill(rows, solutionOf(data), random);
  return solution ? build(rows, solution) : data;
}

/** Shows the digit of a white cell from the start, or hides it again. */
export function toggleGiven(data: KakuroData, x: number, y: number): KakuroData {
  const old = data.rows[y]?.[x];
  if (old === undefined || old === "#") return data;
  return build(setAt(data.rows, new Map([[y * widthOf(data) + x, old === "." ? "1" : "."]])), solutionOf(data));
}

/** Another size; new cells are black. */
export function resize(data: KakuroData, width: number, height: number, random: Random): KakuroData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  const fit = (rows: readonly string[]) => Array.from({ length: height }, (_, y) => (rows[y] ?? "").slice(0, width).padEnd(width, "#"));
  const rows = fit(data.rows);
  return build(rows, fill(rows, fit(rowsOf(solutionOf(data), widthOf(data))).join(""), random)!);
}

/** The same cells with other digits; nothing is given. */
export function shuffleDigits(data: KakuroData, random: Random): KakuroData {
  const rows = data.rows.map((r) => r.replace(/[1-9]/g, "."));
  const solution = fill(rows, "", random);
  return solution ? build(rows, solution) : data;
}

/** Where another solution has a different digit; empty if there is none (or none was found). */
export function differing(data: KakuroData): number[] {
  const { status, solutions } = analyze(data);
  const solution = solutionOf(data);
  const other = status === "ambiguous" ? solutions.find((s) => [...s].some((c, i) => solution[i] !== "#" && c !== solution[i])) : undefined;
  return other ? [...other].flatMap((c, i) => (solution[i] === "#" || c === solution[i] ? [] : [i])) : [];
}

const TRIES = 250;

/**
 * Changes digits until there is only one solution: always a cell that is still open after everything that can be
 * concluded, and only if less stays open afterwards. If that takes too long, some digits are shown from the start.
 * Null if the cells do not make a board.
 */
export function complete(data: KakuroData, random: Random): KakuroData | null {
  const [problem] = findProblems(data);
  if (!problem) return data;
  if (problem === "no-cells" || problem === "lonely") return null;
  const total = (open: readonly number[]) => open.reduce((a, b) => a + b, 0);
  const openCells = (open: readonly number[]) => open.flatMap((n, c) => (n > 0 ? [c] : []));
  let best = data;
  let open = openDigits(data);
  for (let i = 0; i < TRIES && total(open) > 0; i++) {
    const cell = pick(openCells(open), random);
    const solution = solutionOf(best);
    const taken = new Set(peersOf(best, cell).map((p) => solution[p]));
    const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !taken.has(String(d)) && String(d) !== solution[cell]);
    if (digits.length === 0) continue;
    const next = build(best.rows, solution.slice(0, cell) + byExtremes(digits, random)[0] + solution.slice(cell + 1));
    const left = openDigits(next);
    if (total(left) <= total(open)) [best, open] = [next, left];
  }
  // What the rules leave open may still be decided by trying.
  while (analyze(best).status !== "unique") {
    const cell = pick(openCells(open), random);
    best = build(setAt(best.rows, new Map([[cell, "1"]])), solutionOf(best));
    open = openDigits(best);
  }
  return best.rows.join("").includes(".") ? best : null;
}

/** Random black cells, the same when turned by half; every white cell has a run in both directions. */
export function randomCells(width: number, height: number, random: Random): string[] {
  const [w, h] = [width - 1, height - 1];
  for (;;) {
    const black = Array.from({ length: h }, () => Array<boolean>(w).fill(false));
    const set = (x: number, y: number) => {
      black[y]![x] = true;
      black[h - 1 - y]![w - 1 - x] = true;
    };
    const share = 0.2 + random() * 0.12;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (random() < share / 2) set(x, y);
    const white = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && !black[y]![x];
    for (let changed = true; changed; ) {
      changed = false;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          if (!white(x, y) || ((white(x - 1, y) || white(x + 1, y)) && (white(x, y - 1) || white(x, y + 1)))) continue;
          set(x, y);
          changed = true;
        }
      }
    }
    // One piece, and not too much of it lost.
    const all = black.flat().flatMap((b, i) => (b ? [] : [i]));
    const seen = new Set(all.slice(0, 1));
    for (const c of seen) for (const d of all) if ((Math.abs(c - d) === w || (Math.abs(c - d) === 1 && Math.floor(c / w) === Math.floor(d / w)))) seen.add(d);
    if (all.length >= w * h * 0.55 && seen.size === all.length) return ["#".repeat(width), ...black.map((row) => `#${row.map((b) => (b ? "#" : ".")).join("")}`)];
  }
}

/** A random board of this size with exactly one solution, if possible without given digits. */
export function randomize(width: number, height: number, random: Random): KakuroData {
  let best: KakuroData | null = null;
  const given = (d: KakuroData) => d.rows.join("").replace(/[^1-9]/g, "").length;
  for (let i = 0; i < 4; i++) {
    const rows = randomCells(width, height, random);
    const solution = fill(rows, "", random);
    const next = solution && complete(build(rows, solution), random);
    if (next && (!best || given(next) < given(best))) best = next;
    if (best && given(best) === 0) break;
  }
  return best ?? randomize(width, height, random);
}

export function emptyBoard(width: number, height: number): KakuroData {
  const rows = Array.from({ length: height }, () => "#".repeat(width));
  return { rows, across: [], down: [], solution: rows };
}
