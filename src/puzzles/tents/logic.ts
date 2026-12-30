import { analyze } from "./solver.ts";

// Tents and trees: put a tent next to every tree (up, down, left or right). Tents never touch each other, not even
// diagonally, and the numbers say how many stand in each row and column.

export type TentsData = {
  /** "T" = tree, "." = meadow; "A" = a tent of the solution, only in editor drafts. */
  rows: string[];
  /** Tents per row and per column. */
  across: number[];
  down: number[];
};

/** Per cell: "." = open, "A" = tent, "x" = marked as meadow; trees stay "T". */
export type TentsState = { cells: string };

export type Mark = "." | "A" | "x";

export type TentsMove = { cells: number[]; mark: Mark };

export const LIMITS = { minSize: 4, maxSize: 12 } as const;

export type ProblemCode = "no-trees" | "tents-missing" | "unsolvable" | "ambiguous" | "too-hard";
export type Problem = { code: ProblemCode; trees?: number; tents?: number };

export const widthOf = (data: TentsData) => data.rows[0]!.length;

/** The cells beside a cell: 4 = up, down, left, right; 8 = diagonally too. */
export function around(cell: number, width: number, count: number, diagonal: boolean): number[] {
  const [x, y] = [cell % width, Math.floor(cell / width)];
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if ((dx === 0 && dy === 0) || (!diagonal && dx !== 0 && dy !== 0)) continue;
      const [nx, ny] = [x + dx, y + dy];
      if (nx >= 0 && ny >= 0 && nx < width && ny * width + nx < count) out.push(ny * width + nx);
    }
  }
  return out;
}

/** Tents per row and column of a board. */
export function counts(cells: string, width: number): { across: number[]; down: number[] } {
  const height = cells.length / width;
  const across = Array<number>(height).fill(0);
  const down = Array<number>(width).fill(0);
  for (const [i, c] of [...cells].entries()) {
    if (c !== "A") continue;
    across[Math.floor(i / width)]!++;
    down[i % width]!++;
  }
  return { across, down };
}

/** Whether every tree can have a tent of its own beside it and no tent is left over. */
export function paired(cells: string, width: number): boolean {
  const trees = [...cells].flatMap((c, i) => (c === "T" ? [i] : []));
  if (trees.length !== [...cells].filter((c) => c === "A").length) return false;
  const treeOf = new Map<number, number>();
  const assign = (tree: number, tried: Set<number>): boolean =>
    around(tree, width, cells.length, false).some((tent) => {
      if (cells[tent] !== "A" || tried.has(tent)) return false;
      tried.add(tent);
      const other = treeOf.get(tent);
      if (other !== undefined && !assign(other, tried)) return false;
      treeOf.set(tent, tree);
      return true;
    });
  return trees.every((tree) => assign(tree, new Set()));
}

/** Tents that touch another one, or stand beside no tree. */
export function conflicts(cells: string, width: number): Set<number> {
  const out = new Set<number>();
  for (const [i, c] of [...cells].entries()) {
    if (c !== "A") continue;
    if (around(i, width, cells.length, true).some((n) => cells[n] === "A") || !around(i, width, cells.length, false).some((n) => cells[n] === "T")) out.add(i);
  }
  return out;
}

export function createDefault(): TentsData {
  return { rows: ["......", "......", "......", "......", "......", "......"], across: [0, 0, 0, 0, 0, 0], down: [0, 0, 0, 0, 0, 0] };
}

export function findProblems(data: TentsData): Problem[] {
  const cells = data.rows.join("");
  const trees = [...cells].filter((c) => c === "T").length;
  const tents = data.across.reduce((a, b) => a + b, 0);
  if (trees === 0) return [{ code: "no-trees" }];
  if (trees !== tents) return [{ code: "tents-missing", trees, tents }];
  const { status } = analyze(data);
  if (status === "unique") return [];
  return [{ code: status === "none" ? "unsolvable" : status === "multiple" ? "ambiguous" : "too-hard" }];
}

export function validate(raw: unknown): TentsData {
  const draft = parseDraft(raw);
  // Without the author's tents: the numbers are enough.
  const data = { ...draft, rows: draft.rows.map((r) => r.replaceAll("A", ".")) };
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): TentsData {
  const { rows, across, down } = (raw ?? {}) as Partial<Record<keyof TentsData, unknown>>;
  const { minSize, maxSize } = LIMITS;
  if (!Array.isArray(rows) || rows.length < minSize || rows.length > maxSize) throw new Error("rows");
  const width = typeof rows[0] === "string" ? rows[0].length : 0;
  if (width < minSize || width > maxSize) throw new Error("width");
  for (const row of rows) if (typeof row !== "string" || row.length !== width || /[^.TA]/.test(row)) throw new Error("row");
  const numbers = (list: unknown, length: number, name: string): number[] => {
    if (!Array.isArray(list) || list.length !== length || list.some((n) => !Number.isInteger(n) || n < 0 || n > maxSize)) throw new Error(name);
    return [...list] as number[];
  };
  return { rows: rows as string[], across: numbers(across, rows.length, "across"), down: numbers(down, width, "down") };
}

export function initState(data: TentsData): TentsState {
  return { cells: data.rows.join("").replaceAll("A", ".") };
}

export function applyMove(_data: TentsData, state: TentsState, move: TentsMove): TentsState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { cells, mark } = (move ?? {}) as Partial<TentsMove>;
  if (!Array.isArray(cells) || cells.length > state.cells.length || (mark !== "." && mark !== "A" && mark !== "x")) return null;
  if (cells.some((c) => !Number.isInteger(c) || c < 0 || c >= state.cells.length || state.cells[c] === "T")) return null;
  const set = new Set(cells);
  const next = [...state.cells].map((c, i) => (set.has(i) ? mark : c)).join("");
  return next === state.cells ? null : { cells: next };
}

export function isSolved(data: TentsData, state: TentsState): boolean {
  const width = widthOf(data);
  const { across, down } = counts(state.cells, width);
  return (
    across.every((n, i) => n === data.across[i]) &&
    down.every((n, i) => n === data.down[i]) &&
    conflicts(state.cells, width).size === 0 &&
    paired(state.cells, width)
  );
}
