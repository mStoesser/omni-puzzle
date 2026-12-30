import type { Level } from "../../core/difficulty.ts";
import { initState, solvable } from "./logic.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import type { SlidingData, SlidingMove, SlidingState } from "./logic.ts";

// The shortest solution of a large board is far too expensive to find. This solver goes the way people do: first the
// upper rows, then the left columns, tile by tile, each by the shortest way that leaves the finished ones alone. Only
// the last 2×3 tiles are solved together. Once the end is near, it takes the shortest way. It always succeeds and is quick, but takes more moves than needed.

/** The tiles brought home together, step by step; each step leaves those before it where they are. */
function stages(width: number, height: number): number[][] {
  const out: number[][] = [];
  const cell = (x: number, y: number) => y * width + x;
  let [top, left] = [0, 0];
  // Down to 2×3 or 3×2. The last two of a row or column only fit in together.
  while ((width - left) * (height - top) > 6) {
    const rows = height - top >= width - left;
    const line = rows
      ? Array.from({ length: width - left }, (_, i) => cell(left + i, top))
      : Array.from({ length: height - top }, (_, i) => cell(left, top + i));
    for (const c of line.slice(0, -2)) out.push([c]);
    out.push(line.slice(-2));
    if (rows) top++;
    else left++;
  }
  const rest: number[] = [];
  for (let y = top; y < height; y++) for (let x = left; x < width; x++) rest.push(cell(x, y));
  out.push(rest);
  return out;
}

/**
 * The shortest way to bring the tiles of `cells` home without moving a `fixed` cell. The search only looks at the gap
 * and at these tiles. Neighbors are tried in a fixed order, so the way from any state on it is the rest of it.
 */
function bringHome(tiles: readonly number[], width: number, cells: readonly number[], fixed: ReadonlySet<number>): number[] {
  const count = tiles.length;
  const wanted = cells.map((c) => (c + 1) % count);
  type Node = { at: number[]; gap: number; prev: Node | null };
  const start: Node = { at: wanted.map((tile) => tiles.indexOf(tile)), gap: tiles.indexOf(0), prev: null };
  const done = (n: Node) => n.at.every((c, i) => c === cells[i]);
  const seen = new Set([`${start.at}|${start.gap}`]);
  let frontier = [start];
  for (let end = done(start) ? start : null; ; ) {
    if (end) {
      const way: number[] = [];
      for (let n: Node = end; n.prev; n = n.prev) way.push(n.gap);
      return way.reverse();
    }
    const next: Node[] = [];
    for (const node of frontier) {
      const x = node.gap % width;
      const around = [node.gap - width, x > 0 ? node.gap - 1 : -1, x < width - 1 ? node.gap + 1 : -1, node.gap + width];
      for (const cell of around) {
        if (cell < 0 || cell >= count || fixed.has(cell)) continue;
        // The gap itself is one of the tiles in the last stage, and moves the other way.
        const at = node.at.map((c, i) => (wanted[i] === 0 ? cell : c === cell ? node.gap : c));
        const key = `${at}|${cell}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const child: Node = { at, gap: cell, prev: node };
        if (done(child)) {
          end = child;
          break;
        }
        next.push(child);
      }
      if (end) break;
    }
    if (!end && next.length === 0) throw new Error("no way"); // cannot happen on a solvable board
    frontier = next;
  }
}

/** Up to this many slides the shortest way is looked for. */
const NEAR = 14;

/** The shortest way to the finished board if it takes at most NEAR slides; null otherwise. */
function shortest(tiles: readonly number[], width: number): number[] | null {
  const now = [...tiles];
  const count = now.length;
  const far = (tile: number, cell: number) => Math.abs((cell % width) - ((tile - 1) % width)) + Math.abs(Math.floor(cell / width) - Math.floor((tile - 1) / width));
  const total = now.reduce((sum, tile, cell) => sum + (tile === 0 ? 0 : far(tile, cell)), 0);
  const way: number[] = [];
  const go = (gap: number, before: number, left: number, distance: number): boolean => {
    if (distance === 0) return true;
    if (distance > left) return false;
    const x = gap % width;
    for (const cell of [gap - width, x > 0 ? gap - 1 : -1, x < width - 1 ? gap + 1 : -1, gap + width]) {
      if (cell < 0 || cell >= count || cell === before) continue;
      const tile = now[cell]!;
      now[gap] = tile;
      way.push(cell);
      if (go(cell, gap, left - 1, distance - far(tile, cell) + far(tile, gap))) return true;
      way.pop();
      now[cell] = tile;
    }
    return false;
  };
  for (let limit = total; limit <= NEAR; limit++) if (go(tiles.indexOf(0), -1, limit, total)) return way;
  return null;
}

export function solve(data: SlidingData, _limits: SolveLimits, from: SlidingState = initState(data)): SolveResult<SlidingMove> {
  const { width, height } = data;
  let tiles = [...from.tiles];
  if (!solvable(tiles, width)) return { status: "unsolvable" };
  const moves: SlidingMove[] = [];
  const fixed = new Set<number>();
  const near = () => {
    const way = shortest(tiles, width);
    if (way) moves.push(...way.map((cell) => ({ cell })));
    return way !== null;
  };
  if (near()) return { status: "solved", moves };
  for (const cells of stages(width, height)) {
    for (const cell of bringHome(tiles, width, cells, fixed)) {
      const gap = tiles.indexOf(0);
      tiles = tiles.map((tile, i) => (i === gap ? tiles[cell]! : i === cell ? 0 : tile));
      moves.push({ cell });
      if (near()) return { status: "solved", moves };
    }
    for (const c of cells) fixed.add(c);
  }
  return { status: "solved", moves };
}

/** By the way of `solve`: a few slides are easy, a mixed 3×3 board is medium, larger ones hard. */
export function measure(data: SlidingData): Level {
  const result = solve(data, { maxNodes: 0 });
  const length = result.status === "solved" ? result.moves.length : Infinity;
  return length <= 20 ? 1 : length <= 60 ? 2 : 3;
}

