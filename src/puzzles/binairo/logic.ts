import { analyze } from "./solver.ts";

// Binairo: fill the grid with two signs (0 = sun, 1 = moon). Never three of the same next to each other in a row or
// column, as many suns as moons in each, and no two rows (or columns) alike.

/** One string per row: "0" and "1" = given, "." = empty. The board is square. */
export type BinairoData = { rows: string[] };

/** Like the rows, joined, with what the player entered. */
export type BinairoState = { cells: string };

export type Sign = "0" | "1" | ".";

export type BinairoMove = { cell: number; sign: Sign };

export const SIZES = [4, 6, 8, 10, 12] as const;

export type ProblemCode = "conflict" | "already-solved" | "unsolvable" | "ambiguous" | "too-hard";

/** The cells of every row, then of every column. */
export function linesOf(n: number): number[][] {
  const range = [...Array(n).keys()];
  return [...range.map((y) => range.map((x) => y * n + x)), ...range.map((x) => range.map((y) => y * n + x))];
}

/** Cells that break a rule: three alike in a row, too many of a sign in a line, two full lines alike. */
export function conflicts(cells: string, n: number): Set<number> {
  const out = new Set<number>();
  const lines = linesOf(n);
  const full = new Map<string, number>();
  for (const [index, line] of lines.entries()) {
    const text = line.map((c) => cells[c]).join("");
    for (let i = 0; i + 2 < n; i++) {
      if (text[i] !== "." && text[i] === text[i + 1] && text[i] === text[i + 2]) for (const k of [i, i + 1, i + 2]) out.add(line[k]!);
    }
    for (const sign of "01") {
      const same = line.filter((c) => cells[c] === sign);
      if (same.length > n / 2) for (const c of same) out.add(c);
    }
    if (text.includes(".")) continue;
    // Rows are only compared with rows, columns with columns.
    const key = `${index < n ? "row" : "column"} ${text}`;
    const twin = full.get(key);
    if (twin === undefined) full.set(key, index);
    else for (const c of [...line, ...lines[twin]!]) out.add(c);
  }
  return out;
}

export function createDefault(): BinairoData {
  return { rows: ["1..0..", "..00.1", ".00..1", "......", "00.1..", ".1..00"] };
}

export function findProblems(data: BinairoData): ProblemCode[] {
  const cells = data.rows.join("");
  if (conflicts(cells, data.rows.length).size > 0) return ["conflict"];
  if (!cells.includes(".")) return ["already-solved"];
  const { status } = analyze(data);
  if (status === "unique") return [];
  return [status === "none" ? "unsolvable" : status === "multiple" ? "ambiguous" : "too-hard"];
}

export function validate(raw: unknown): BinairoData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): BinairoData {
  const rows = (raw as { rows?: unknown } | null | undefined)?.rows;
  if (!Array.isArray(rows) || !(SIZES as readonly number[]).includes(rows.length)) throw new Error("rows");
  for (const row of rows) if (typeof row !== "string" || row.length !== rows.length || /[^01.]/.test(row)) throw new Error("row");
  return { rows: rows as string[] };
}

export function initState(data: BinairoData): BinairoState {
  return { cells: data.rows.join("") };
}

export function isGiven(data: BinairoData, cell: number): boolean {
  const n = data.rows.length;
  return data.rows[Math.floor(cell / n)]?.[cell % n] !== ".";
}

export function applyMove(data: BinairoData, state: BinairoState, move: BinairoMove): BinairoState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { cell, sign } = (move ?? {}) as Partial<BinairoMove>;
  if (!Number.isInteger(cell) || cell! < 0 || cell! >= state.cells.length || (sign !== "0" && sign !== "1" && sign !== ".")) return null;
  if (isGiven(data, cell!) || state.cells[cell!] === sign) return null;
  return { cells: state.cells.slice(0, cell) + sign + state.cells.slice(cell! + 1) };
}

export function isSolved(data: BinairoData, state: BinairoState): boolean {
  return !state.cells.includes(".") && conflicts(state.cells, data.rows.length).size === 0;
}
