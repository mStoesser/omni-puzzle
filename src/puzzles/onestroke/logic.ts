import { analyze } from "./solver.ts";

// Draw a figure without lifting the pen: every line exactly once. The figure has its points on a grid; a line may be
// a one-way street.

/** From point to point (y * width + x); with "1" only in this direction. */
export type Line = [from: number, to: number, oneWay?: 1];

export type OneStrokeData = { width: number; height: number; lines: Line[] };

/** The points visited so far. */
export type OneStrokeState = { path: number[] };

/**
 * Begin at a point or draw on to it. The point before the last one takes the last line back; at the beginning another
 * point begins there instead and the same one takes the beginning back.
 */
export type OneStrokeMove = { to: number };

export const LIMITS = { minSize: 2, maxSize: 7, minLines: 3, maxLines: 48 } as const;

export type Problem = { code: "too-few-lines" | "too-many-lines" | "disconnected" | "odd-points" | "one-way" | "too-hard"; count?: number };

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Points between two points, both included: a line never passes over a point without stopping there. */
export function pointsBetween(width: number, from: number, to: number): number[] {
  const [x, y] = [from % width, Math.floor(from / width)];
  const [dx, dy] = [(to % width) - x, Math.floor(to / width) - y];
  const n = gcd(Math.abs(dx), Math.abs(dy));
  return Array.from({ length: n + 1 }, (_, i) => (n === 0 ? from : (y + (dy / n) * i) * width + x + (dx / n) * i));
}

export const sameLine = (line: Line, a: number, b: number) => (line[0] === a && line[1] === b) || (line[0] === b && line[1] === a);

/** The line that leads from a to b, as an index; -1 if there is none or it is a one-way street the other way. */
export const lineTo = (data: OneStrokeData, a: number, b: number) => data.lines.findIndex((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a && !l[2]));

/** The drawn lines, as indices in the order of drawing. */
export const drawn = (data: OneStrokeData, path: readonly number[]) => path.slice(1).map((to, i) => lineTo(data, path[i]!, to));

export const usedPoints = (data: OneStrokeData) => new Set(data.lines.flatMap(([a, b]) => [a, b]));

/** Points where an odd number of lines meet. More than two of them cannot be drawn. */
export function oddPoints(data: OneStrokeData): number[] {
  const degree = new Map<number, number>();
  for (const [a, b] of data.lines) for (const p of [a, b]) degree.set(p, (degree.get(p) ?? 0) + 1);
  return [...degree].flatMap(([p, n]) => (n % 2 === 1 ? [p] : [])).sort((a, b) => a - b);
}

function connected(data: OneStrokeData): boolean {
  const all = usedPoints(data);
  const seen = new Set([...all].slice(0, 1));
  for (const p of seen) for (const [a, b] of data.lines) if (a === p || b === p) seen.add(a === p ? b : a);
  return seen.size === all.size;
}

export function findProblems(data: OneStrokeData): Problem[] {
  if (data.lines.length < LIMITS.minLines) return [{ code: "too-few-lines" }];
  if (data.lines.length > LIMITS.maxLines) return [{ code: "too-many-lines" }];
  if (!connected(data)) return [{ code: "disconnected" }];
  const odd = oddPoints(data).length;
  if (odd > 2) return [{ code: "odd-points", count: odd }];
  const { status } = analyze(data);
  return status === "solvable" ? [] : [{ code: status === "unsolvable" ? "one-way" : "too-hard" }];
}

export const createDefault = (): OneStrokeData => ({ width: 4, height: 4, lines: [] });

const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

export function parseDraft(raw: unknown): OneStrokeData {
  const { width, height, lines } = (raw ?? {}) as Record<string, unknown>;
  if (!isInt(width, LIMITS.minSize, LIMITS.maxSize) || !isInt(height, LIMITS.minSize, LIMITS.maxSize)) throw new Error("onestroke: bad size");
  if (!Array.isArray(lines) || lines.length > 200) throw new Error("onestroke: bad lines");
  const seen = new Set<string>();
  const clean = lines.map((line: unknown): Line => {
    if (!Array.isArray(line) || line.length < 2 || line.length > 3 || (line.length === 3 && line[2] !== 1)) throw new Error("onestroke: bad line");
    const [a, b] = line as unknown[];
    if (!isInt(a, 0, width * height - 1) || !isInt(b, 0, width * height - 1) || pointsBetween(width, a, b).length !== 2) throw new Error("onestroke: bad line");
    const key = `${Math.min(a, b)},${Math.max(a, b)}`;
    if (seen.has(key)) throw new Error("onestroke: line twice");
    seen.add(key);
    return line.length === 3 ? [a, b, 1] : [a, b];
  });
  return { width, height, lines: clean };
}

export function validate(raw: unknown): OneStrokeData {
  const data = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`onestroke: ${problem.code}`);
  return data;
}

export const initState = (): OneStrokeState => ({ path: [] });

export function applyMove(data: OneStrokeData, { path }: OneStrokeState, move: OneStrokeMove): OneStrokeState | null {
  const to = (move as Partial<OneStrokeMove> | null)?.to;
  if (!isInt(to, 0, data.width * data.height - 1) || !usedPoints(data).has(to)) return null;
  const last = path.at(-1);
  if (last === undefined) return { path: [to] };
  if (path.at(-2) === to) return { path: path.slice(0, -1) };
  if (path.length === 1 && to === last) return { path: [] };
  const line = lineTo(data, last, to);
  if (line >= 0 && !drawn(data, path).includes(line)) return { path: [...path, to] };
  return path.length === 1 ? { path: [to] } : null;
}

export const isSolved = (data: OneStrokeData, { path }: OneStrokeState) => path.length === data.lines.length + 1;

/** Points that can be drawn to next. */
export function nextPoints(data: OneStrokeData, { path }: OneStrokeState): number[] {
  const last = path.at(-1);
  if (last === undefined) return [];
  const used = new Set(drawn(data, path));
  return [...usedPoints(data)].filter((p) => {
    const line = lineTo(data, last, p);
    return line >= 0 && !used.has(line);
  });
}
