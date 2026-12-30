import { DELTA, DIRS } from "../../core/grid.ts";

// Color paths ("Flow"): connect the two dots of every color with a path from cell to cell. Paths must not cross, and
// at the end every cell must be covered. Walls are never covered.
//
// `rows` holds one character per cell: "." empty, "#" wall, "a"–"j" a dot of that color (each color has two).
// Cells are numbered y · width + x.

export type FlowData = { rows: string[] };

/**
 * The path drawn per color, from either of its dots; missing = none. A path has at least two cells and is complete
 * when it ends on the other dot.
 */
export type FlowState = { paths: Readonly<Record<string, readonly number[]>> };

/** Replaces the path of a color (one stroke); an empty path removes it. */
export type FlowMove = { color: string; path: readonly number[] };

export const LIMITS = { minSize: 3, maxSize: 9, maxColors: 10 } as const;

export const COLOR_IDS = "abcdefghij";

export type ProblemCode = "no-dots" | "single-dot" | "too-many-dots";

export type Problem = { code: ProblemCode; color?: string };

export function createDefault(): FlowData {
  return { rows: ["ab..", ".cb.", "....", ".ac."] };
}

export function width(data: FlowData): number {
  return data.rows[0]?.length ?? 0;
}

export function height(data: FlowData): number {
  return data.rows.length;
}

export function isColor(ch: string | undefined): ch is string {
  return ch !== undefined && ch.length === 1 && COLOR_IDS.includes(ch);
}

/** The cells of each color's dots, colors in alphabetical order. */
export function dots(data: FlowData): Map<string, number[]> {
  const found = new Map<string, number[]>();
  [...data.rows.join("")].forEach((ch, cell) => {
    if (isColor(ch)) found.set(ch, [...(found.get(ch) ?? []), cell]);
  });
  return new Map([...found].sort(([a], [b]) => (a < b ? -1 : 1)));
}

export function findProblems(data: FlowData): Problem[] {
  const found = dots(data);
  if (found.size === 0) return [{ code: "no-dots" }];
  const problems: Problem[] = [];
  for (const [color, cells] of found) {
    if (cells.length === 1) problems.push({ code: "single-dot", color });
    if (cells.length > 2) problems.push({ code: "too-many-dots", color });
  }
  return problems;
}

/** Validates untrusted data and returns a clean copy. Throws on any problem. */
export function validate(raw: unknown): FlowData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.map((p) => p.code).join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): FlowData {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("data is not an object");
  const { rows } = raw as Record<string, unknown>;
  if (!Array.isArray(rows) || rows.length < LIMITS.minSize || rows.length > LIMITS.maxSize) throw new Error("rows");
  const w = typeof rows[0] === "string" ? rows[0].length : -1;
  if (w < LIMITS.minSize || w > LIMITS.maxSize) throw new Error("width");
  for (const row of rows) {
    if (typeof row !== "string" || row.length !== w || !/^[.#a-j]*$/.test(row)) throw new Error("row");
  }
  return { rows: [...rows] as string[] };
}

export function initState(_data: FlowData): FlowState {
  return { paths: {} };
}

export function neighbours(data: FlowData, cell: number): number[] {
  const w = width(data);
  const x = cell % w;
  const y = Math.floor(cell / w);
  const result: number[] = [];
  for (const dir of DIRS) {
    const nx = x + DELTA[dir][0];
    const ny = y + DELTA[dir][1];
    if (nx >= 0 && ny >= 0 && nx < w && ny < height(data)) result.push(ny * w + nx);
  }
  return result;
}

/** Whether `path` can be drawn for `color`: from one of its dots, step by step, over free cells, ending at the other dot. */
function isPath(data: FlowData, color: string, path: readonly number[]): boolean {
  const cells = data.rows.join("");
  if (path.length < 2 || new Set(path).size !== path.length || cells[path[0]!] !== color) return false;
  return path.every((cell, i) => {
    if (i === 0) return true;
    if (!neighbours(data, path[i - 1]!).includes(cell)) return false;
    return cells[cell] === "." || (cells[cell] === color && i === path.length - 1);
  });
}

/** A drawn path cuts the others where it runs over them: they keep the part before the first covered cell. */
export function applyMove(data: FlowData, state: FlowState, move: FlowMove): FlowState | null {
  if (typeof move !== "object" || move === null || !isColor(move.color) || !Array.isArray(move.path)) return null;
  const { color, path } = move;
  const before = state.paths[color];
  const { [color]: _old, ...others } = state.paths;
  if (path.length === 0) return before ? { paths: others } : null;
  if (path.length > width(data) * height(data) || !isPath(data, color, path)) return null;
  if (before && before.length === path.length && before.every((cell, i) => cell === path[i])) return null;
  const covered = new Set<number>(path);
  const paths: Record<string, readonly number[]> = { [color]: [...path] };
  for (const [other, cells] of Object.entries(others)) {
    const cut = cells.findIndex((cell) => covered.has(cell));
    if (cut === -1) paths[other] = cells;
    else if (cut >= 2) paths[other] = cells.slice(0, cut);
  }
  return { paths };
}

export function isComplete(data: FlowData, path: readonly number[] | undefined): boolean {
  if (!path || path.length < 2) return false;
  const w = width(data);
  const last = path.at(-1)!;
  return data.rows[Math.floor(last / w)]![last % w] !== ".";
}

/** Solved when every color is connected and no cell is left uncovered. */
export function isSolved(data: FlowData, state: FlowState): boolean {
  const colors = [...dots(data).keys()];
  if (colors.length === 0 || !colors.every((color) => isComplete(data, state.paths[color]))) return false;
  const covered = colors.reduce((sum, color) => sum + state.paths[color]!.length, 0);
  return covered === openCells(data);
}

/** The cells left empty although every color is connected (the last step to the solution); [] before that and when solved. */
export function missingCells(data: FlowData, state: FlowState): number[] {
  const colors = [...dots(data).keys()];
  if (colors.length === 0 || !colors.every((color) => isComplete(data, state.paths[color]))) return [];
  const covered = new Set(Object.values(state.paths).flat());
  return [...data.rows.join("")].flatMap((ch, cell) => (ch === "#" || covered.has(cell) ? [] : [cell]));
}

/** Number of cells to cover. */
export function openCells(data: FlowData): number {
  return [...data.rows.join("")].filter((ch) => ch !== "#").length;
}

// --- Drawing a stroke, cell by cell (pointer and keyboard) ---

/** The stroke that starts at `cell`: a new one from a dot, or a drawn path from there on; null if nothing is there. */
export function startStroke(data: FlowData, state: FlowState, cell: number): FlowMove | null {
  const ch = data.rows.join("")[cell];
  for (const [color, path] of Object.entries(state.paths)) {
    const at = path.indexOf(cell);
    // On a dot the path starts anew, from this dot; on a path it goes on from here.
    if (at > 0 && ch === ".") return { color, path: path.slice(0, at + 1) };
  }
  return isColor(ch) ? { color: ch, path: [cell] } : null;
}

/** The stroke one step further; the same one if the step is not possible. Going back over the stroke shortens it. */
export function extendStroke(data: FlowData, stroke: FlowMove, cell: number): FlowMove {
  const { color, path } = stroke;
  const at = path.indexOf(cell);
  if (at >= 0) return at === path.length - 1 ? stroke : { color, path: path.slice(0, at + 1) };
  const next = [...path, cell];
  return isPath(data, color, next) ? { color, path: next } : stroke;
}

/**
 * The stroke towards a cell further away (the pointer skipped some, or moved diagonally): step by step, the longer
 * distance first, around the corner if that is blocked. Stops where it cannot go on.
 */
export function strokeTowards(data: FlowData, stroke: FlowMove, cell: number): FlowMove {
  if (stroke.path.includes(cell)) return extendStroke(data, stroke, cell);
  const w = width(data);
  let current = stroke;
  for (;;) {
    const head = current.path.at(-1)!;
    const dx = (cell % w) - (head % w);
    const dy = Math.floor(cell / w) - Math.floor(head / w);
    const steps = [
      { distance: Math.abs(dx), to: head + Math.sign(dx) },
      { distance: Math.abs(dy), to: head + Math.sign(dy) * w },
    ].filter((s) => s.distance > 0 && !current.path.includes(s.to));
    steps.sort((a, b) => b.distance - a.distance);
    const next = steps.map((s) => extendStroke(data, current, s.to)).find((s) => s !== current);
    if (!next) return current;
    current = next;
  }
}

/** The move a finished stroke makes: a stroke that never left its dot removes the color's path. */
export function strokeMove(stroke: FlowMove): FlowMove {
  return stroke.path.length < 2 ? { color: stroke.color, path: [] } : stroke;
}
