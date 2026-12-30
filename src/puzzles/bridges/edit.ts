import { pick } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, islandsOf, widthOf } from "./logic.ts";
import type { BridgesData } from "./logic.ts";
import { analyze, stepsOf } from "./solver.ts";

/** Sets a cell to a digit or "."; the same digit again clears it. Same object if nothing changes. */
export function setCell(data: BridgesData, tool: string, x: number, y: number): BridgesData {
  const row = data.rows[y];
  if (row?.[x] === undefined || !/^[.1-8]$/.test(tool)) return data;
  const next = row[x] === tool ? "." : tool;
  return next === row[x] ? data : { rows: data.rows.map((r, i) => (i === y ? r.slice(0, x) + next + r.slice(x + 1) : r)) };
}

/** Another size; what lies outside is lost. */
export function resize(data: BridgesData, width: number, height: number): BridgesData {
  const { minSize, maxSize } = LIMITS;
  if (width < minSize || height < minSize || width > maxSize || height > maxSize) return data;
  return { rows: Array.from({ length: height }, (_, y) => (data.rows[y] ?? "").slice(0, width).padEnd(width, ".")) };
}

const TRIES = 300;
const CHOICE = 20;

/** One random board with a way to connect everything; nothing says it is the only one. */
function grow(width: number, height: number, random: Random): BridgesData {
  const cells = new Array<string>(width * height).fill(".");
  const number = new Map<number, number>();
  const first = Math.floor(random() * cells.length);
  cells[first] = "1"; // any digit while growing
  number.set(first, 0);
  const goal = Math.round((width * height) / (4.2 + random() * 1.5));
  const near = (p: number) => [p % width > 0 ? p - 1 : -1, p % width < width - 1 ? p + 1 : -1, p - width, p + width].some((q) => cells[q] === "1");
  for (let i = 0; i < 600 && number.size < goal; i++) {
    const from = pick([...number.keys()], random);
    const [dx, dy] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]] as const, random);
    const [x, y] = [from % width, Math.floor(from / width)];
    const length = 2 + Math.floor(random() * 3);
    const [ex, ey] = [x + dx * length, y + dy * length];
    if (ex < 0 || ey < 0 || ex >= width || ey >= height) continue;
    const way = Array.from({ length }, (_, k) => (y + dy * (k + 1)) * width + x + dx * (k + 1));
    const end = way.pop()!;
    const joins = cells[end] === "1"; // closes a circle
    if (way.some((c) => cells[c] !== ".") || (joins ? random() < 0.4 : cells[end] !== "." || near(end))) continue;
    const count = random() < 0.45 ? 2 : 1;
    for (const c of way) cells[c] = "#"; // a bridge
    cells[end] = "1";
    number.set(from, number.get(from)! + count);
    number.set(end, (number.get(end) ?? 0) + count);
  }
  return { rows: Array.from({ length: height }, (_, r) => Array.from({ length: width }, (_, c) => number.get(r * width + c) || ".").join("")) };
}

/** A random board of this size with exactly one solution, the hardest of several; null if none was found. */
export function randomize(data: BridgesData, random: Random): BridgesData | null {
  let best: BridgesData | null = null;
  let steps = -1;
  let found = 0;
  for (let i = 0; i < TRIES && found < CHOICE; i++) {
    const next = grow(widthOf(data), data.rows.length, random);
    if (islandsOf(next).length < LIMITS.minIslands || analyze(next).status !== "unique") continue;
    found++;
    const n = stepsOf(next);
    if (n > steps) [best, steps] = [next, n];
  }
  return best;
}
