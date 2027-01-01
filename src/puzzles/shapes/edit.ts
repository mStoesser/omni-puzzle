import { pick } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LETTERS, LIMITS, areasOf, connectedPart, covered, firstForm, fromCut, pieceOf } from "./logic.ts";
import type { ShapesData } from "./logic.ts";
import { solve } from "./solver.ts";

// Pure changes for the editor. Each returns the same object if nothing changes.

const cuts = new WeakMap<ShapesData, string[]>();

/** How the figure is cut: from the draft, or (when remixing) any solution; without one, everything is loose. */
export function cutOf(data: ShapesData): string[] {
  if (data.cut) return data.cut;
  let cut = cuts.get(data);
  if (!cut) {
    const cells = [...data.figure.join("")];
    const result = solve(data, { maxNodes: 40_000 });
    if (result.status === "solved") {
      for (const { piece, to } of result.moves) for (const c of (to && covered(data, piece, to)) ?? []) cells[c] = LETTERS[piece]!;
    }
    cuts.set(data, (cut = toRows(cells, data.figure[0]!.length)));
  }
  return cut;
}

const toRows = (cells: readonly string[], width: number): string[] =>
  Array.from({ length: cells.length / width }, (_, y) => cells.slice(y * width, (y + 1) * width).join(""));

/** Gives every connected part a letter of its own, in the order of the first cells. null if there are too many. */
function build(cells: readonly string[], width: number, flip: boolean): ShapesData | null {
  const out = cells.map((c): string => (c === "." ? "." : "#"));
  const areas = areasOf([cells.join("")]).flatMap((area) => {
    const parts: number[][] = [];
    for (let rest = area; rest.length > 0; ) {
      const part = connectedPart(rest, width);
      parts.push(part);
      rest = rest.filter((c) => !part.includes(c));
    }
    return parts;
  });
  if (areas.length > LETTERS.length) return null;
  areas.sort((a, b) => Math.min(...a) - Math.min(...b)).forEach((area, i) => {
    for (const c of area) out[c] = LETTERS[i]!;
  });
  return fromCut(toRows(out, width), flip);
}

/** Changes single cells; the same object if nothing differs. */
function withCells(data: ShapesData, changes: ReadonlyMap<number, string>): ShapesData {
  const cut = cutOf(data);
  const cells = [...cut.join("")];
  if ([...changes].every(([i, c]) => cells[i] === c)) return data;
  for (const [i, c] of changes) cells[i] = c;
  return build(cells, cut[0]!.length, data.flip) ?? data;
}

/** Adds a cell to the figure; one that belongs to a piece keeps it. */
export const addCell = (data: ShapesData, cell: number): ShapesData => (cutOf(data).join("")[cell] === "." ? withCells(data, new Map([[cell, "#"]])) : data);

export const eraseCell = (data: ShapesData, cell: number): ShapesData => withCells(data, new Map([[cell, "."]]));

const NEW = "*"; // stands for a piece that build() names

/** Starts a new piece with this cell, also outside the figure so far. */
export function startPiece(data: ShapesData, cell: number): ShapesData {
  const cells = cutOf(data).join("");
  if (cells[cell] !== "." && cells[cell] !== "#" && [...cells].filter((c) => c === cells[cell]).length === 1) return data;
  return withCells(data, new Map([[cell, NEW]]));
}

/** Adds a neighboring cell to the piece of `to`. Same object if that is not possible. */
export function joinPiece(data: ShapesData, to: number, cell: number): ShapesData {
  const cut = cutOf(data);
  const cells = cut.join("");
  const letter = cells[to]!;
  if (letter === "." || letter === "#" || cells[cell] === letter) return data;
  const piece = [...cells].flatMap((c, i) => (c === letter ? [i] : []));
  if (piece.length >= LIMITS.maxPiece || connectedPart([...piece, cell], cut[0]!.length).length !== piece.length + 1) return data;
  return withCells(data, new Map([[cell, letter]]));
}

export function resize(data: ShapesData, width: number, height: number): ShapesData {
  const cut = cutOf(data);
  const cells = Array.from({ length: height }, (_, y) => (cut[y] ?? "").slice(0, width).padEnd(width, "."));
  return build([...cells.join("")], width, data.flip) ?? data;
}

export const setFlip = (data: ShapesData, flip: boolean): ShapesData => (data.flip === flip ? data : fromCut(cutOf(data), flip));

export const clear = (data: ShapesData): ShapesData => fromCut(data.figure.map((r) => ".".repeat(r.length)), data.flip);

const TRIES = 60;

/**
 * Cuts the figure into random pieces; with `rest` only the cells without a piece. Tries often and keeps the best cut:
 * few tiny pieces, few equal ones, not too many.
 */
export function randomCut(data: ShapesData, random: Random, rest = false): ShapesData {
  const cut = cutOf(data);
  const width = cut[0]!.length;
  const fixed = [...cut.join("")].map((c) => (rest || c === "." ? c : "#"));
  const open = fixed.flatMap((c, i) => (c === "#" ? [i] : []));
  if (open.length === 0) return data;
  const size = open.length <= 24 ? 4 : open.length <= 48 ? 5 : LIMITS.maxPiece;
  const near = new Map(open.map((c) => [c, open.filter((d) => connectedPart([c, d], width).length === 2 && c !== d)]));
  let best: number[][] = [];
  let bestCost = Infinity;
  for (let i = 0; i < TRIES; i++) {
    const areas = cutOnce(open, near, size, random);
    const forms = new Set(areas.map((a) => firstForm(pieceOf(a, width), data.flip)));
    const cost = areas.filter((a) => a.length < 3).length * 3 + (areas.length - forms.size) + Math.max(0, areas.length - LIMITS.maxPieces) * 10;
    if (cost < bestCost) [best, bestCost] = [areas, cost];
  }
  const free = [...LETTERS].filter((l) => !fixed.includes(l));
  if (best.length > free.length) return data;
  best.forEach((area, i) => {
    for (const c of area) fixed[c] = free[i]!;
  });
  return build(fixed, width, data.flip) ?? data;
}

function cutOnce(open: readonly number[], near: ReadonlyMap<number, readonly number[]>, size: number, random: Random): number[][] {
  const free = new Set(open);
  const freeNear = (c: number) => near.get(c)!.filter((d) => free.has(d));
  const areas: number[][] = [];
  while (free.size > 0) {
    // Start in the tightest corner, so no crumbs stay behind.
    const tight = Math.min(...[...free].map((c) => freeNear(c).length));
    const first = pick([...free].filter((c) => freeNear(c).length === tight), random);
    const area = [first];
    free.delete(first);
    const wanted = size - (size > 3 && random() < 0.3 ? 1 : 0);
    while (area.length < wanted) {
      const edge = [...new Set(area.flatMap(freeNear))];
      if (edge.length === 0) break;
      const least = Math.min(...edge.map((c) => freeNear(c).length));
      const next = pick(random() < 0.6 ? edge.filter((c) => freeNear(c).length === least) : edge, random);
      area.push(next);
      free.delete(next);
    }
    // A crumb joins a neighbor that still has room.
    const host = area.length < 3 ? areas.find((a) => a.length + area.length <= LIMITS.maxPiece && area.some((c) => near.get(c)!.some((d) => a.includes(d)))) : undefined;
    if (host) host.push(...area);
    else areas.push(area);
  }
  return areas;
}
