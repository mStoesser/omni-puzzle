import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, shapeFor } from "./logic.ts";
import type { LoopData, LoopMove, LoopState, Shape } from "./logic.ts";

const MAX_NODES = 1500;

// Edges while solving: 0 = open, 1 = line, 2 = empty.
type Edges = Uint8Array;

type Board = { shape: Shape; numbers: Int8Array };

const boardOf = (data: LoopData): Board => ({ shape: shapeFor(data), numbers: Int8Array.from(data.rows.join(""), (c) => (c === "." ? -1 : Number(c))) });

/** Follows from single numbers and corners as far as possible; false = contradiction. */
function local({ shape, numbers }: Board, edges: Edges): boolean {
  const { ofCell, ofCorner } = shape;
  for (let changed = true; changed; ) {
    changed = false;
    const fill = (list: readonly number[], value: number) => {
      for (const e of list) if (edges[e] === 0) edges[e] = value;
      changed = true;
    };
    for (let c = 0; c < numbers.length; c++) {
      const n = numbers[c]!;
      if (n < 0) continue;
      const list = ofCell[c]!;
      let [on, open] = [0, 0];
      for (const e of list) {
        if (edges[e] === 1) on++;
        else if (edges[e] === 0) open++;
      }
      if (on > n || on + open < n) return false;
      if (open > 0 && on === n) fill(list, 2);
      else if (open > 0 && on + open === n) fill(list, 1);
    }
    for (const list of ofCorner) {
      let [on, open] = [0, 0];
      for (const e of list) {
        if (edges[e] === 1) on++;
        else if (edges[e] === 0) open++;
      }
      // No end and no branch: a corner has two lines or none.
      if (on > 2 || (on === 1 && open === 0)) return false;
      if (open > 0 && (on === 2 || (on === 0 && open === 1))) fill(list, 2);
      else if (on === 1 && open === 1) fill(list, 1);
    }
  }
  return true;
}

/** As `local`, but also keeps the line from closing too early. */
function propagate(board: Board, edges: Edges): boolean {
  const { shape, numbers } = board;
  const parent = new Int16Array(shape.ofCorner.length);
  const root = (c: number): number => {
    while (parent[c] !== c) c = parent[c] = parent[parent[c]!]!;
    return c;
  };
  for (;;) {
    if (!local(board, edges)) return false;
    for (let c = 0; c < parent.length; c++) parent[c] = c;
    let lines = 0;
    let closed = false;
    for (let e = 0; e < edges.length; e++) {
      if (edges[e] !== 1) continue;
      lines++;
      const [a, b] = [root(shape.ends[e]![0]), root(shape.ends[e]![1])];
      if (a === b) closed = true;
      else parent[a] = b;
    }
    // With all numbers met, the closed line must be all there is; every other open edge stays empty.
    const met = () => numbers.every((n, c) => n < 0 || shape.ofCell[c]!.filter((e) => edges[e] === 1).length === n);
    const single = () => {
      let first = -1;
      for (let e = 0; e < edges.length; e++) {
        if (edges[e] !== 1) continue;
        const r = root(shape.ends[e]![0]);
        if (first < 0) first = r;
        else if (r !== first) return false;
      }
      return true;
    };
    if (closed) {
      if (!single() || !met()) return false;
      for (let e = 0; e < edges.length; e++) if (edges[e] === 0) edges[e] = 2;
      return true;
    }
    if (lines === 0) return edges.includes(0);
    const one = single();
    let changed = false;
    for (let e = 0; e < edges.length; e++) {
      if (edges[e] !== 0 || root(shape.ends[e]![0]) !== root(shape.ends[e]![1])) continue;
      // This edge would close the line: only right if that finishes everything.
      if (one) {
        edges[e] = 1;
        const done = met();
        edges[e] = 0;
        if (done) continue;
      }
      edges[e] = 2;
      changed = true;
    }
    if (!changed) return edges.includes(0);
  }
}

export type Analysis = { status: "unique" | "ambiguous" | "unsolvable" | "too-hard"; solutions: string[] };

const cache = new WeakMap<LoopData, Analysis>();
const text = (edges: Edges) => Array.from(edges, (e) => (e === 1 ? "-" : ".")).join("");

/** An open edge at the end of a line, else beside a number: there a guess says most. */
function choose({ shape, numbers }: Board, edges: Edges): number {
  for (const list of shape.ofCorner) {
    if (!list.some((e) => edges[e] === 1)) continue;
    const open = list.find((e) => edges[e] === 0);
    if (open !== undefined) return open;
  }
  for (const n of [3, 1, 2]) {
    for (let c = 0; c < numbers.length; c++) {
      const open = numbers[c] === n ? shape.ofCell[c]!.find((e) => edges[e] === 0) : undefined;
      if (open !== undefined) return open;
    }
  }
  return edges.indexOf(0);
}

/** Looks for up to two solutions. */
export function analyze(data: LoopData, maxNodes = MAX_NODES): Analysis {
  const known = cache.get(data);
  if (known) return known;
  const board = boardOf(data);
  const solutions: string[] = [];
  let nodes = 0;
  const search = (edges: Edges): void => {
    if (solutions.length > 1 || ++nodes > maxNodes || !propagate(board, edges)) return;
    if (!edges.includes(0)) {
      solutions.push(text(edges));
      return;
    }
    const e = choose(board, edges);
    for (const value of [1, 2]) {
      const next = edges.slice();
      next[e] = value;
      search(next);
    }
  };
  search(new Uint8Array(board.shape.edges));
  const status = solutions.length > 1 ? "ambiguous" : nodes > maxNodes ? "too-hard" : solutions.length === 1 ? "unique" : "unsolvable";
  const result: Analysis = { status, solutions };
  cache.set(data, result);
  return result;
}

/** How often one has to try an edge and see it fail; 0 = numbers, corners and "not closed too early" are enough. */
export function stepsOf(data: LoopData): number {
  const board = boardOf(data);
  const edges: Edges = new Uint8Array(board.shape.edges);
  if (!propagate(board, edges)) return 0;
  let steps = 0;
  for (let changed = true; changed && edges.includes(0); ) {
    changed = false;
    for (let e = 0; e < edges.length; e++) {
      for (const value of [1, 2]) {
        if (edges[e] !== 0) continue;
        const test = edges.slice();
        test[e] = value;
        if (propagate(board, test)) continue;
        edges[e] = 3 - value;
        propagate(board, edges);
        steps++;
        changed = true;
      }
    }
  }
  return edges.includes(0) ? Infinity : steps;
}

export function measure(data: LoopData): Level {
  const steps = stepsOf(data);
  return steps <= 5 ? 1 : steps <= 16 ? 2 : 3;
}

/** Takes away the wrong lines and draws the missing ones; marks for empty edges are only an aid. */
export function solve(data: LoopData, _limits: SolveLimits, from: LoopState = initState(data)): SolveResult<LoopMove> {
  const { status, solutions } = analyze(data);
  if (status === "too-hard") return { status: "aborted" };
  const goal = solutions[0];
  if (goal === undefined) return { status: "unsolvable" };
  const moves = [...from.edges].flatMap((c, edge): LoopMove[] => ((c === "-") === (goal[edge] === "-") ? [] : [{ edge, to: goal[edge] as "." | "-" }]));
  // One line after the other along the loop looks better than row by row.
  return { status: "solved", moves: [...moves.filter((m) => m.to === "."), ...along(shapeFor(data), goal).flatMap((e) => moves.filter((m) => m.edge === e && m.to === "-"))] };
}

/** The edges of a closed line in their order. */
function along(shape: Shape, edges: string): number[] {
  const out = [edges.indexOf("-")];
  let corner = shape.ends[out[0]!]![1];
  for (;;) {
    const next = shape.ofCorner[corner]!.find((e) => edges[e] === "-" && e !== out.at(-1))!;
    if (next === out[0]) return out;
    out.push(next);
    const [a, b] = shape.ends[next]!;
    corner = corner === a ? b : a;
  }
}
