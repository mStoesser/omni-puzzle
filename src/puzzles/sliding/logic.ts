import { IMAGE_LIMITS, parseImageRef } from "../../core/images.ts";
import type { ImageRef } from "../../core/images.ts";

// Sliding puzzle: tiles 1, 2, 3 … on a board with one gap. A tap on a tile in line with the gap slides it (and those
// between) towards it. Solved when the tiles are in order with the gap at the end. The tiles can show a photo.

export type SlidingData = {
  width: number;
  height: number;
  /** The tile of every cell, row by row; 0 = the gap. */
  start: number[];
  /** A photo cut into tiles instead of plain numbers. */
  image?: ImageRef;
  /** Numbers on top of the photo. */
  numbers?: true;
};

export type SlidingState = { tiles: readonly number[] };

/** The cell whose tile slides towards the gap. */
export type SlidingMove = { cell: number };

export const LIMITS = { minSize: 3, maxSize: 5 } as const;

export type ProblemCode = "already-solved" | "unsolvable" | "image-no-alt";

/** The tiles in order, the gap at the end. */
export const goalOf = (count: number): number[] => Array.from({ length: count }, (_, i) => (i + 1) % count);

const isGoal = (tiles: readonly number[]) => tiles.every((tile, i) => tile === (i + 1) % tiles.length);

/**
 * Whether the tiles can be brought in order. Every slide is a swap with the gap, so the parity of the permutation and
 * the distance of the gap to its corner go hand in hand.
 */
export function solvable(tiles: readonly number[], width: number): boolean {
  const count = tiles.length;
  const seen = new Set<number>();
  let swaps = 0;
  for (let i = 0; i < count; i++) {
    let length = 0;
    for (let at = i; !seen.has(at); at = (tiles[at]! + count - 1) % count) {
      seen.add(at);
      length++;
    }
    if (length > 0) swaps += length - 1;
  }
  const gap = tiles.indexOf(0);
  const distance = width - 1 - (gap % width) + (count / width - 1 - Math.floor(gap / width));
  return swaps % 2 === distance % 2;
}

export function createDefault(): SlidingData {
  return { width: 3, height: 3, start: [1, 2, 3, 4, 0, 5, 7, 8, 6] };
}

export function findProblems(data: SlidingData): ProblemCode[] {
  const problems: ProblemCode[] = [];
  if (isGoal(data.start)) problems.push("already-solved");
  else if (!solvable(data.start, data.width)) problems.push("unsolvable");
  if (data.image && data.image.alt.trim() === "") problems.push("image-no-alt");
  return problems;
}

export function validate(raw: unknown): SlidingData {
  const data = parseDraft(raw);
  const problems = findProblems(data);
  if (problems.length > 0) throw new Error(`invalid puzzle: ${problems.join(", ")}`);
  return data;
}

/** Checks only the structure and returns a clean copy; editor drafts may still have problems. */
export function parseDraft(raw: unknown): SlidingData {
  const { width, height, start, image, numbers } = (raw ?? {}) as Partial<Record<keyof SlidingData, unknown>>;
  const size = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= LIMITS.minSize && (n as number) <= LIMITS.maxSize;
  if (!size(width) || !size(height)) throw new Error("size");
  if (!Array.isArray(start) || start.length !== width * height || goalOf(start.length).some((tile) => !start.includes(tile))) throw new Error("start");
  const data: SlidingData = { width, height, start: [...start] as number[] };
  if (image !== undefined) {
    data.image = parseImageRef(image);
    if (numbers === true) data.numbers = true;
    else if (numbers !== undefined) throw new Error("numbers");
  }
  return data;
}

export const imageKeys = (data: SlidingData): string[] => (data.image ? [data.image.key] : []);

export function initState(data: SlidingData): SlidingState {
  return { tiles: data.start };
}

/** The tiles after sliding the one in `cell`; null if it is not in line with the gap. */
export function slide(tiles: readonly number[], width: number, cell: number): number[] | null {
  const gap = tiles.indexOf(0);
  if (cell === gap || !Number.isInteger(cell) || cell < 0 || cell >= tiles.length) return null;
  const row = Math.floor(cell / width) === Math.floor(gap / width);
  if (!row && cell % width !== gap % width) return null;
  const step = (row ? 1 : width) * Math.sign(cell - gap);
  const next = [...tiles];
  for (let at = gap; at !== cell; at += step) next[at] = tiles[at + step]!;
  next[cell] = 0;
  return next;
}

export function applyMove(data: SlidingData, state: SlidingState, move: SlidingMove): SlidingState | null {
  const tiles = slide(state.tiles, data.width, (move ?? {}).cell);
  return tiles && { tiles };
}

export function isSolved(_data: SlidingData, state: SlidingState): boolean {
  return isGoal(state.tiles);
}
