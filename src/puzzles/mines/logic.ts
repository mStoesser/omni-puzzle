import { analyze } from "./solver.ts";

// Minesweeper without guessing: some cells hide mines; an opened cell says how many of its up to eight neighbors do.
// One cell is open from the start, and from there every further cell can be worked out (checked by the solver).

export type MinesData = {
  /** "*" = mine, "." = free. */
  rows: string[];
  /** The cell that is open from the start, together with everything around it that has no mine near. */
  start: number;
};

/** Per cell: "." = covered, "o" = open, "f" = flag, "x" = the mine that was opened: the attempt is over. */
export type MinesState = { cells: string };

/** Open a cell, or put up or take away a flag. Opening an open number opens the rest once all its mines have flags. */
export type MinesMove = { cell: number; act: "open" | "flag" };

export const LIMITS = { minSize: 5, maxSize: 12 } as const;

export type ProblemCode = "no-mines" | "start-on-mine" | "too-many-mines" | "needs-guess" | "too-hard";

export const widthOf = (data: MinesData) => data.rows[0]!.length;
export const mineCount = (data: MinesData) => [...data.rows.join("")].filter((c) => c === "*").length;

const neighborLists = new Map<string, readonly (readonly number[])[]>();

/** The up to eight neighbors of every cell. */
export function neighbors(width: number, height: number): readonly (readonly number[])[] {
  const key = `${width}x${height}`;
  let list = neighborLists.get(key);
  if (!list) {
    list = Array.from({ length: width * height }, (_, i) => {
      const [x, y] = [i % width, Math.floor(i / width)];
      const out: number[] = [];
      for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
        for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) if (nx !== x || ny !== y) out.push(ny * width + nx);
      }
      return out;
    });
    neighborLists.set(key, list);
  }
  return list;
}

/** How many neighbors of every cell are mines. */
export function numbersOf(data: MinesData): number[] {
  const cells = data.rows.join("");
  return neighbors(widthOf(data), data.rows.length).map((list) => list.filter((n) => cells[n] === "*").length);
}

/** Opens cells; around a 0 everything else opens by itself, flags too. */
export function spread(data: MinesData, cells: string, from: readonly number[]): string {
  const near = neighbors(widthOf(data), data.rows.length);
  const numbers = numbersOf(data);
  const next = [...cells];
  const queue = [...from];
  for (let cell = queue.pop(); cell !== undefined; cell = queue.pop()) {
    if (next[cell] === "o") continue;
    next[cell] = "o";
    if (numbers[cell] === 0) queue.push(...near[cell]!);
  }
  return next.join("");
}

export function createDefault(): MinesData {
  return { rows: ["........", "........", "........", "........", "........", "........", "........", "........"], start: 0 };
}

export function findProblems(data: MinesData): ProblemCode[] {
  const mines = mineCount(data);
  if (mines === 0) return ["no-mines"];
  if (data.rows.join("")[data.start] === "*") return ["start-on-mine"];
  if (mines > (data.rows.length * widthOf(data)) / 2) return ["too-many-mines"];
  const { status } = analyze(data);
  return status === "solvable" ? [] : [status === "stuck" ? "needs-guess" : "too-hard"];
}

export function validate(raw: unknown): MinesData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): MinesData {
  const { rows, start } = (raw ?? {}) as Partial<Record<keyof MinesData, unknown>>;
  const { minSize, maxSize } = LIMITS;
  if (!Array.isArray(rows) || rows.length < minSize || rows.length > maxSize) throw new Error("rows");
  const width = typeof rows[0] === "string" ? rows[0].length : 0;
  if (width < minSize || width > maxSize) throw new Error("width");
  for (const row of rows) if (typeof row !== "string" || row.length !== width || /[^.*]/.test(row)) throw new Error("row");
  if (!Number.isInteger(start) || (start as number) < 0 || (start as number) >= width * rows.length) throw new Error("start");
  return { rows: rows as string[], start: start as number };
}

export function initState(data: MinesData): MinesState {
  return { cells: spread(data, ".".repeat(widthOf(data) * data.rows.length), [data.start]) };
}

export const isOver = (state: MinesState) => state.cells.includes("x");

export function applyMove(data: MinesData, state: MinesState, move: MinesMove): MinesState | null {
  // Moves also come from links and the server, so nothing about them is certain.
  const { cell, act } = (move ?? {}) as Partial<MinesMove>;
  const { cells } = state;
  if (!Number.isInteger(cell) || cell! < 0 || cell! >= cells.length || isOver(state)) return null;
  const now = cells[cell!]!;
  const put = (c: string) => ({ cells: cells.slice(0, cell) + c + cells.slice(cell! + 1) });
  if (act === "flag") return now === "o" ? null : put(now === "f" ? "." : "f");
  if (act !== "open" || now === "f") return null;
  const mines = data.rows.join("");
  let open = [cell!];
  if (now === "o") {
    // All mines around have flags: the rest can be opened at once.
    const near = neighbors(widthOf(data), data.rows.length)[cell!]!;
    open = near.filter((n) => cells[n] === ".");
    if (open.length === 0 || near.filter((n) => cells[n] === "f").length !== numbersOf(data)[cell!]) return null;
  }
  const hit = open.find((c) => mines[c] === "*");
  if (hit !== undefined) return { cells: cells.slice(0, hit) + "x" + cells.slice(hit + 1) };
  return { cells: spread(data, cells, open) };
}

export function isSolved(data: MinesData, state: MinesState): boolean {
  const mines = data.rows.join("");
  return [...state.cells].every((c, i) => (mines[i] === "*" ? c !== "x" : c === "o"));
}
