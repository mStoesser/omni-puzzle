// Laying shapes: pieces made of squares are turned (and flipped, if allowed) until they fill the figure without a gap.
// Any way to fill it counts. The shared puzzle holds only the figure and the pieces; how the author cut them out
// (`cut`) stays in the draft.

export type ShapesData = {
  /** One string per row: "#" belongs to the figure, "." does not. */
  figure: string[];
  /** Pieces as rows joined by "/": "##./.##". Each turned to its first form in the alphabet, larger pieces first. */
  pieces: string[];
  /** Whether pieces may be flipped. */
  flip: boolean;
  /** Editor only: one letter per cell of a piece, "#" for cells of the figure without one. */
  cut?: string[];
};

/** `turn`: quarter turns clockwise; 4–7 are the same, flipped left to right before. x/y: top left of the turned piece. */
export type Placement = { x: number; y: number; turn: number };

export type ShapesState = { placed: (Placement | null)[] };

/** `to: null` puts the piece back. */
export type ShapesMove = { piece: number; to: Placement | null };

export const LIMITS = { maxSize: 10, minCells: 4, maxCells: 60, minPieces: 2, maxPieces: 12, maxPiece: 6 } as const;
export const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export type ProblemCode = "too-small" | "too-large" | "loose" | "too-few" | "too-many";

export type Cell = readonly [x: number, y: number];
export type Shape = { width: number; height: number; cells: readonly Cell[] };

const flipped = (rows: readonly string[]) => rows.map((r) => [...r].reverse().join(""));
const turned = (rows: readonly string[]) => Array.from(rows[0]!, (_, x) => rows.map((r) => r[x]).reverse().join(""));

function rowsOf(piece: string, turn: number): string[] {
  let rows = piece.split("/");
  if (turn >= 4) rows = flipped(rows);
  for (let i = turn % 4; i > 0; i--) rows = turned(rows);
  return rows;
}

const shapes = new Map<string, Shape>();

/** A piece turned `turn` times, its cells counted from the top left. */
export function shapeOf(piece: string, turn: number): Shape {
  const key = `${turn}${piece}`;
  let shape = shapes.get(key);
  if (!shape) {
    const rows = rowsOf(piece, turn);
    shape = { width: rows[0]!.length, height: rows.length, cells: rows.flatMap((r, y) => [...r].flatMap((c, x): Cell[] => (c === "#" ? [[x, y]] : []))) };
    shapes.set(key, shape);
  }
  return shape;
}

/** The turns of a piece that look different. */
export function turnsOf(piece: string, flip: boolean): number[] {
  const seen = new Set<string>();
  return Array.from({ length: flip ? 8 : 4 }, (_, turn) => turn).filter((turn) => {
    const rows = rowsOf(piece, turn).join("/");
    return !seen.has(rows) && seen.add(rows);
  });
}

/** The same piece in its first form: tells nothing about how it lies in the figure. */
export const firstForm = (piece: string, flip: boolean): string =>
  turnsOf(piece, flip).map((turn) => rowsOf(piece, turn).join("/")).sort()[0]!;

export const sizeOf = (piece: string): number => piece.replaceAll(/[^#]/g, "").length;

/** Cells (y * width + x) as a piece. */
export function pieceOf(cells: readonly number[], width: number): string {
  const xs = cells.map((c) => c % width);
  const ys = cells.map((c) => Math.floor(c / width));
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const has = new Set(cells);
  return Array.from({ length: bottom - top + 1 }, (_, y) =>
    Array.from({ length: right - left + 1 }, (_, x) => (has.has((top + y) * width + left + x) ? "#" : ".")).join("")).join("/");
}

/** The cells that hang together with the first one. */
export function connectedPart(cells: readonly number[], width: number): number[] {
  const part = new Set(cells.slice(0, 1));
  for (const c of part) {
    for (const d of cells) if ((Math.abs(c - d) === width || (Math.abs(c - d) === 1 && Math.floor(c / width) === Math.floor(d / width))) && !part.has(d)) part.add(d);
  }
  return [...part];
}

/** Large pieces first; plain character order, so every device sorts alike. */
const comparePieces = (a: string, b: string) => sizeOf(b) - sizeOf(a) || (a < b ? -1 : a > b ? 1 : 0);

/** The cells of every piece that is cut out, in the order of their first cells. */
export function areasOf(cut: readonly string[]): number[][] {
  const areas = new Map<string, number[]>();
  [...cut.join("")].forEach((c, i) => {
    if (c !== "." && c !== "#") areas.set(c, [...(areas.get(c) ?? []), i]);
  });
  return [...areas.values()];
}

/** Figure and pieces that belong to a cut. */
export function fromCut(cut: readonly string[], flip: boolean): ShapesData {
  const width = cut[0]!.length;
  return {
    figure: cut.map((r) => r.replaceAll(/[^.]/g, "#")),
    pieces: areasOf(cut).map((cells) => firstForm(pieceOf(cells, width), flip)).sort(comparePieces),
    flip,
    cut: [...cut],
  };
}

export const cellCount = (data: Pick<ShapesData, "figure">): number => sizeOf(data.figure.join(""));

export function findProblems(data: ShapesData): ProblemCode[] {
  const cells = cellCount(data);
  if (cells < LIMITS.minCells) return ["too-small"];
  const problems: ProblemCode[] = [];
  if (cells > LIMITS.maxCells) problems.push("too-large");
  if (data.pieces.reduce((sum, p) => sum + sizeOf(p), 0) !== cells) problems.push("loose");
  else if (data.pieces.length < LIMITS.minPieces) problems.push("too-few");
  if (data.pieces.length > LIMITS.maxPieces) problems.push("too-many");
  return problems;
}

export const createDefault = (): ShapesData => fromCut(["#####", "#####", "#####", "#####"], true);

const isGrid = (raw: unknown, allowed: RegExp): raw is string[] =>
  Array.isArray(raw) && raw.length >= 1 && raw.length <= LIMITS.maxSize &&
  raw.every((r) => typeof r === "string" && r.length >= 1 && r.length <= LIMITS.maxSize && r.length === (raw[0] as string).length && allowed.test(r));

function isPiece(raw: unknown, flip: boolean): raw is string {
  if (typeof raw !== "string" || raw.length > 40 || !/^[#.]+(\/[#.]+)*$/.test(raw)) return false;
  const rows = raw.split("/");
  const width = rows[0]!.length;
  if (rows.some((r) => r.length !== width)) return false;
  const cells = [...rows.join("")].flatMap((c, i) => (c === "#" ? [i] : []));
  // Its first form also has no empty edge, as pieceOf leaves none.
  return cells.length >= 1 && cells.length <= LIMITS.maxPiece && connectedPart(cells, width).length === cells.length && firstForm(pieceOf(cells, width), flip) === raw;
}

export function parseDraft(raw: unknown): ShapesData {
  const { figure, pieces, flip, cut } = (raw ?? {}) as Record<string, unknown>;
  if (typeof flip !== "boolean") throw new Error("shapes: bad flip");
  if (cut !== undefined) {
    if (!isGrid(cut, /^[.#A-Za-z0-9]*$/)) throw new Error("shapes: bad cut");
    const width = cut[0]!.length;
    if (areasOf(cut).some((cells) => cells.length > LIMITS.maxPiece || connectedPart(cells, width).length !== cells.length)) throw new Error("shapes: bad piece");
    return fromCut(cut, flip); // figure and pieces follow from it
  }
  if (!isGrid(figure, /^[.#]*$/)) throw new Error("shapes: bad figure");
  if (!Array.isArray(pieces) || pieces.length > LIMITS.maxPieces || !pieces.every((p) => isPiece(p, flip))) throw new Error("shapes: bad pieces");
  return { figure: [...figure], pieces: [...pieces].sort(comparePieces), flip };
}

/** Without empty rows and columns around the figure. */
function cropped(figure: readonly string[]): string[] {
  const cells = [...figure.join("")].flatMap((c, i) => (c === "#" ? [i] : []));
  return pieceOf(cells, figure[0]!.length).split("/");
}

export function validate(raw: unknown): ShapesData {
  const { figure, pieces, flip } = parseDraft(raw);
  const [problem] = findProblems({ figure, pieces, flip });
  if (problem) throw new Error(`shapes: ${problem}`);
  return { figure: cropped(figure), pieces, flip };
}

/** A copy with one entry changed. */
export const replaced = <T>(list: readonly T[], index: number, value: T): T[] => list.map((old, i) => (i === index ? value : old));

export const initState = (data: ShapesData): ShapesState => ({ placed: data.pieces.map(() => null) });

/** The cells (y * width + x) a piece covers there; null if it sticks out of the figure. */
export function covered(data: ShapesData, piece: number, { x, y, turn }: Placement): number[] | null {
  const width = data.figure[0]!.length;
  const cells: number[] = [];
  for (const [dx, dy] of shapeOf(data.pieces[piece]!, turn).cells) {
    if (data.figure[y + dy]?.[x + dx] !== "#") return null;
    cells.push((y + dy) * width + x + dx);
  }
  return cells;
}

/** Which piece lies on every cell; -1 = none. */
export function occupied(data: ShapesData, state: ShapesState): number[] {
  const cells = Array<number>(data.figure.length * data.figure[0]!.length).fill(-1);
  state.placed.forEach((at, i) => {
    for (const c of (at && covered(data, i, at)) ?? []) cells[c] = i;
  });
  return cells;
}

/** Whether the piece can lie there; the other pieces stay where they are. */
export function fits(data: ShapesData, state: ShapesState, piece: number, at: Placement): boolean {
  const taken = occupied(data, state);
  return covered(data, piece, at)?.every((c) => taken[c] === -1 || taken[c] === piece) ?? false;
}

export function applyMove(data: ShapesData, state: ShapesState, move: ShapesMove): ShapesState | null {
  const { piece, to } = move;
  if (!Number.isInteger(piece) || piece < 0 || piece >= data.pieces.length) return null;
  const from = state.placed[piece]!;
  if (to === null) return from === null ? null : { placed: replaced(state.placed, piece, null) };
  const { x, y, turn } = to;
  if (![x, y, turn].every(Number.isInteger) || turn < 0 || turn >= (data.flip ? 8 : 4)) return null;
  if (from?.x === x && from.y === y && from.turn === turn) return null;
  return fits(data, state, piece, to) ? { placed: replaced(state.placed, piece, { x, y, turn }) } : null;
}

/** The pieces have as many squares as the figure and never overlap, so all of them placed means no gap. */
export const isSolved = (_data: ShapesData, state: ShapesState): boolean => state.placed.every((at) => at !== null);
