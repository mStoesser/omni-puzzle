import { analyze } from "./solver.ts";

// Slitherlink: one single closed line along the edges of the cells. A number says how many of the four edges of its
// cell belong to the line.

export type LoopData = {
  /** "0"–"3" = number, "." = none. */
  rows: string[];
  /** Editor only: the cells inside the line ("#"), to get numbers for a shape of one's own. Never leaves the device. */
  area?: string[];
};

/** Per edge (see edgesOf): "." = open, "-" = line, "x" = marked as empty. */
export type LoopState = { edges: string };
export type LoopMove = { edge: number; to: "." | "-" | "x" };

export const LIMITS = { minSize: 4, maxSize: 10 } as const;

export type ProblemCode = "no-numbers" | "unsolvable" | "ambiguous" | "too-hard";

export const widthOf = (data: { rows: readonly string[] }) => data.rows[0]!.length;

/** Edges by number: first the horizontal ones row by row, then the vertical ones. */
export type Shape = {
  width: number;
  height: number;
  edges: number;
  /** The four edges of every cell: above, below, left, right. */
  ofCell: readonly (readonly number[])[];
  /** The up to four edges at every corner. */
  ofCorner: readonly (readonly number[])[];
  /** The two corners of every edge. */
  ends: readonly (readonly [number, number])[];
};

const shapes = new Map<string, Shape>();

export function shapeOf(width: number, height: number): Shape {
  const key = `${width}x${height}`;
  const known = shapes.get(key);
  if (known) return known;
  const across = (x: number, y: number) => y * width + x;
  const down = (x: number, y: number) => (height + 1) * width + y * (width + 1) + x;
  const edges = (height + 1) * width + height * (width + 1);
  const ends: [number, number][] = [];
  const corner = (x: number, y: number) => y * (width + 1) + x;
  for (let y = 0; y <= height; y++) for (let x = 0; x < width; x++) ends.push([corner(x, y), corner(x + 1, y)]);
  for (let y = 0; y < height; y++) for (let x = 0; x <= width; x++) ends.push([corner(x, y), corner(x, y + 1)]);
  const ofCorner: number[][] = Array.from({ length: (width + 1) * (height + 1) }, () => []);
  ends.forEach((pair, e) => pair.forEach((c) => ofCorner[c]!.push(e)));
  const ofCell = Array.from({ length: width * height }, (_, i) => {
    const [x, y] = [i % width, Math.floor(i / width)];
    return [across(x, y), across(x, y + 1), down(x, y), down(x + 1, y)];
  });
  const shape = { width, height, edges, ofCell, ofCorner, ends };
  shapes.set(key, shape);
  return shape;
}

export const shapeFor = (data: LoopData) => shapeOf(widthOf(data), data.rows.length);

export function findProblems(data: LoopData): ProblemCode[] {
  if (!/[0-3]/.test(data.rows.join(""))) return ["no-numbers"];
  const { status } = analyze(data);
  return status === "unique" ? [] : [status];
}

export const createDefault = (): LoopData => ({ rows: Array.from({ length: 6 }, () => ".".repeat(6)) });

function parseRows(raw: unknown, allowed: RegExp): string[] {
  const { minSize, maxSize } = LIMITS;
  if (!Array.isArray(raw) || raw.length < minSize || raw.length > maxSize) throw new Error("loop: bad rows");
  const width = typeof raw[0] === "string" ? raw[0].length : 0;
  if (width < minSize || width > maxSize) throw new Error("loop: bad width");
  for (const row of raw as unknown[]) if (typeof row !== "string" || row.length !== width || !allowed.test(row)) throw new Error("loop: bad row");
  return [...(raw as string[])];
}

export function parseDraft(raw: unknown): LoopData {
  const data = (raw ?? {}) as Record<string, unknown>;
  const rows = parseRows(data.rows, /^[.0-3]*$/);
  if (data.area === undefined) return { rows };
  const area = parseRows(data.area, /^[.#]*$/);
  if (area.length !== rows.length || area[0]!.length !== rows[0]!.length) throw new Error("loop: bad area");
  return { rows, area };
}

export function validate(raw: unknown): LoopData {
  const { rows } = parseDraft(raw);
  const [problem] = findProblems({ rows });
  if (problem) throw new Error(`loop: ${problem}`);
  return { rows };
}

export const initState = (data: LoopData): LoopState => ({ edges: ".".repeat(shapeFor(data).edges) });

export function applyMove(_data: LoopData, { edges }: LoopState, move: LoopMove): LoopState | null {
  const { edge, to } = (move ?? {}) as Partial<LoopMove>;
  if (typeof edge !== "number" || !Number.isInteger(edge) || edge < 0 || edge >= edges.length) return null;
  if ((to !== "." && to !== "-" && to !== "x") || edges[edge] === to) return null;
  return { edges: edges.slice(0, edge) + to + edges.slice(edge + 1) };
}

/** Do the lines form one single closed line? */
export function isLoop(shape: Shape, edges: string): boolean {
  const lines = [...edges].flatMap((c, e) => (c === "-" ? [e] : []));
  if (lines.length === 0) return false;
  let count = 0;
  let edge = lines[0]!;
  let corner = shape.ends[edge]![0];
  do {
    const [a, b] = shape.ends[edge]!;
    corner = corner === a ? b : a;
    const next = shape.ofCorner[corner]!.filter((e) => e !== edge && edges[e] === "-");
    if (next.length !== 1) return false;
    edge = next[0]!;
    count++;
  } while (edge !== lines[0] && count <= lines.length);
  return count === lines.length;
}

/** Lines around every cell. */
export const linesAround = (shape: Shape, edges: string) => shape.ofCell.map((list) => list.filter((e) => edges[e] === "-").length);

export function isSolved(data: LoopData, { edges }: LoopState): boolean {
  const shape = shapeFor(data);
  const cells = data.rows.join("");
  return linesAround(shape, edges).every((n, i) => cells[i] === "." || n === Number(cells[i])) && isLoop(shape, edges);
}
