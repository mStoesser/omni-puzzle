import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { dots, height, initState, isColor, isComplete, neighbours, width } from "./logic.ts";
import type { FlowData, FlowMove, FlowState } from "./logic.ts";

// Dynamic programming over the "broken profile": the cells are filled row by row, and of everything filled so far only
// the open path ends that lead on into unfilled cells matter – at most one per column plus one to the right. Each open
// end has a label: the color of the dot its path comes from, or a number it shares with the other open end of the same
// path if that path has no dot yet. Fillings with the same labels can be continued in the same ways, so only one of
// them is kept (and whether there were several, for uniqueness). That is exact: "unsolvable" is a proof.
//
// Every cell is covered, so an empty cell has exactly two path ends and a dot has one.

/** Labels: 0 = no open end, 1–10 = color, 11 and up = pairs without a dot. */
const FIRST_PAIR = 11;

/**
 * Profiles counted as one search node: they are much cheaper than the states of the other solvers. So every 9×9 board
 * stays within the server's limit (at most about 0.3 s, usually far less).
 */
const PROFILES_PER_NODE = 10;

type Node = { parent: Node | null; right: boolean; down: boolean; many: boolean };

type Filled = { result: "solved"; edges: { right: boolean; down: boolean }[]; unique: boolean } | { result: "unsolvable" | "aborted" };

/** `cells`: one character per cell as in FlowData. */
function fill(cells: string, w: number, limits: SolveLimits): Filled {
  let nodes = 0;
  // Profile: labels of the ends leading down per column (index 0 … w-1), then the one leading right (index w).
  let layer = new Map<string, Node>([[String.fromCharCode(...new Array<number>(w + 1).fill(0)), { parent: null, right: false, down: false, many: false }]]);
  for (let cell = 0; cell < cells.length; cell++) {
    const x = cell % w;
    const ch = cells[cell]!;
    const rightFree = x < w - 1 && cells[cell + 1] !== "#";
    const downFree = cell + w < cells.length && cells[cell + w] !== "#";
    const next = new Map<string, Node>();
    const add = (labels: number[], parent: Node, right: boolean, down: boolean) => {
      const key = canonical(labels);
      const known = next.get(key);
      if (known) known.many = true;
      else next.set(key, { parent, right, down, many: parent.many });
    };
    for (const [key, node] of layer) {
      const labels = Array.from(key, (c) => c.charCodeAt(0));
      const up = labels[x]!;
      const left = labels[w]!;
      labels[x] = 0;
      labels[w] = 0;
      if (ch === "#") {
        if (!up && !left) add(labels, node, false, false);
        continue;
      }
      if (isColor(ch)) {
        const color = ch.charCodeAt(0) - 96;
        if (up && left) continue;
        const end = up || left;
        if (end) {
          if (end >= FIRST_PAIR) relabel(labels, end, color);
          else if (end !== color) continue;
          add(labels, node, false, false);
          continue;
        }
        if (rightFree) add(put(labels, w, color), node, true, false);
        if (downFree) add(put(labels, x, color), node, false, true);
        continue;
      }
      if (up && left) {
        if (up >= FIRST_PAIR) {
          if (up === left) continue; // a closed loop
          relabel(labels, up, left);
        } else if (left >= FIRST_PAIR) relabel(labels, left, up);
        else if (up !== left) continue;
        add(labels, node, false, false);
      } else if (up || left) {
        const end = up || left;
        if (rightFree) add(put(labels, w, end), node, true, false);
        if (downFree) add(put(labels, x, end), node, false, true);
      } else if (rightFree && downFree) {
        const pair = 99; // renumbered by canonical()
        add(put(put(labels, w, pair), x, pair), node, true, true);
      }
    }
    nodes += next.size;
    if (nodes > limits.maxNodes * PROFILES_PER_NODE) return { result: "aborted" };
    if (next.size === 0) return { result: "unsolvable" };
    layer = next;
  }
  // After the last cell no end is open, so there is exactly one profile.
  const [end] = layer.values();
  const edges: { right: boolean; down: boolean }[] = [];
  for (let node: Node = end!; node.parent; node = node.parent) edges.push({ right: node.right, down: node.down });
  return { result: "solved", edges: edges.reverse(), unique: !end!.many };
}

function put(labels: readonly number[], at: number, label: number): number[] {
  const copy = [...labels];
  copy[at] = label;
  return copy;
}

function relabel(labels: number[], from: number, to: number) {
  for (let i = 0; i < labels.length; i++) if (labels[i] === from) labels[i] = to;
}

/** Pairs numbered in the order they appear, as a string. */
function canonical(labels: readonly number[]): string {
  const names = new Map<number, number>();
  let key = "";
  for (const label of labels) {
    let name = label;
    if (label >= FIRST_PAIR) {
      name = names.get(label) ?? FIRST_PAIR + names.size;
      names.set(label, name);
    }
    key += String.fromCharCode(name);
  }
  return key;
}

/** The path of every color, from its first dot. */
function solution(data: FlowData, cells: string, limits: SolveLimits): { paths: Map<string, number[]>; unique: boolean } | "unsolvable" | "aborted" {
  // The profile is as wide as a row, so the shorter side becomes the row.
  const w = width(data);
  const h = height(data);
  const turned = w > h;
  const at = (cell: number) => (turned ? (cell % h) * w + Math.floor(cell / h) : cell);
  const grid = turned ? Array.from(cells, (_, i) => cells[at(i)]!).join("") : cells;
  const rowLength = turned ? h : w;
  const filled = fill(grid, rowLength, limits);
  if (filled.result !== "solved") return filled.result;
  const joined = new Map<number, number[]>();
  const join = (a: number, b: number) => {
    joined.set(a, [...(joined.get(a) ?? []), b]);
    joined.set(b, [...(joined.get(b) ?? []), a]);
  };
  filled.edges.forEach(({ right, down }, i) => {
    if (right) join(at(i), at(i + 1));
    if (down) join(at(i), at(i + rowLength));
  });
  const paths = new Map<string, number[]>();
  for (const [color, [first]] of dots(data)) {
    if (cells[first!] === "#") continue;
    const path = [first!];
    for (;;) {
      const next = joined.get(path.at(-1)!)?.find((c) => c !== path.at(-2));
      if (next === undefined) break;
      path.push(next);
    }
    paths.set(color, path);
  }
  return { paths, unique: filled.unique };
}

/**
 * One stroke per color, so the shortest solution has as many moves as there are colors. From a running attempt (M53),
 * finished paths stay if the rest can be solved around them; otherwise the whole board is solved anew.
 */
export function solve(data: FlowData, limits: SolveLimits, from: FlowState = initState(data)): SolveResult<FlowMove> {
  const cells = data.rows.join("");
  const done = Object.values(from.paths).filter((path) => isComplete(data, path));
  let found: ReturnType<typeof solution> = "unsolvable";
  if (done.length > 0) {
    const covered = new Set(done.flat());
    const rest = Array.from(cells, (ch, i) => (covered.has(i) ? "#" : ch)).join("");
    found = solution(data, rest, limits);
  }
  if (found === "unsolvable") found = solution(data, cells, limits);
  if (typeof found === "string") return { status: found };
  const moves: FlowMove[] = [];
  for (const [color, path] of found.paths) {
    const drawn = from.paths[color];
    if (!drawn || !(samePath(drawn, path) || samePath(drawn, [...path].reverse()))) moves.push({ color, path });
  }
  return { status: "solved", moves };
}

/** Whether there is exactly one solution; null if there is none or it takes too long. */
export function hasUniqueSolution(data: FlowData, limits: SolveLimits): boolean | null {
  const found = solution(data, data.rows.join(""), limits);
  return typeof found === "string" ? null : found.unique;
}

function samePath(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((cell, i) => cell === b[i]);
}

/**
 * A random board whose dots have a solution: a random path through all cells (moved around by "backbites"), cut into
 * one piece per color. `random` in [0, 1).
 */
export function randomBoard(w: number, h: number, colors: number, random: () => number): FlowData {
  const empty: FlowData = { rows: new Array<string>(h).fill(".".repeat(w)) };
  // Start: row by row, back and forth.
  let path = Array.from({ length: w * h }, (_, i) => {
    const y = Math.floor(i / w);
    return y * w + (y % 2 ? w - 1 - (i % w) : i % w);
  });
  for (let i = 0; i < w * h * 12; i++) {
    if (random() < 0.5) path.reverse();
    // The end joins a neighbour on the path; the cell after that neighbour becomes the new end.
    const around = neighbours(empty, path.at(-1)!).filter((c) => c !== path.at(-2));
    const at = path.indexOf(around[Math.floor(random() * around.length)]!);
    path = [...path.slice(0, at + 1), ...path.slice(at + 1).reverse()];
  }
  // Cut into pieces of at least 3 cells (two dots side by side would be no puzzle); the rest is spread at random.
  const lengths = new Array<number>(colors).fill(3);
  for (let left = w * h - 3 * colors; left > 0; left--) lengths[Math.floor(random() * colors)]! += 1;
  const cells = new Array<string>(w * h).fill(".");
  let start = 0;
  lengths.forEach((length, i) => {
    const color = String.fromCharCode(97 + i);
    cells[path[start]!] = color;
    cells[path[start + length - 1]!] = color;
    start += length;
  });
  return { rows: Array.from({ length: h }, (_, y) => cells.slice(y * w, (y + 1) * w).join("")) };
}
