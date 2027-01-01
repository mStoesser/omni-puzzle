import { inBounds } from "../../core/grid.ts";
import type { Point } from "../../core/grid.ts";
import { pick, shuffled } from "../../core/random.ts";
import type { Random } from "../../core/random.ts";
import { LIMITS, findProblems, meshes, overlaps, run } from "./logic.ts";
import type { FixedGear, Gear, GearsData, Size } from "./logic.ts";
import { solve } from "./solver.ts";

// Pure changes for the editor. Each returns the same object if nothing changes.

export const TOOLS = ["axle", "drive", "goal", "fixed", "size", "erase"] as const;
export type Tool = (typeof TOOLS)[number];
export const isTool = (value: string): value is Tool => (TOOLS as readonly string[]).includes(value);

const at = (p: Point) => (q: Point) => q.x === p.x && q.y === p.y;

/** The gear on a cell, or the one whose body covers it. */
export function gearAt(data: GearsData, p: Point): number {
  const exact = data.gears.findIndex(at(p));
  return exact >= 0 || data.axles.some(at(p)) ? exact : data.gears.findIndex((g) => Math.hypot(g.x - p.x, g.y - p.y) < g.size);
}

export function applyTool(data: GearsData, tool: Tool, p: Point): GearsData {
  const axles = data.axles.filter((a) => !at(p)(a));
  if (tool === "erase") {
    if (axles.length < data.axles.length) return { ...data, axles };
    const index = gearAt(data, p);
    return index < 0 ? data : { ...data, gears: data.gears.filter((_, i) => i !== index) };
  }
  const index = data.gears.findIndex(at(p));
  const old = data.gears[index];
  const change = (gear: FixedGear): GearsData => ({ ...data, gears: data.gears.map((g, i) => (i === index ? gear : g)) });
  if (tool === "size") {
    const touched = gearAt(data, p);
    return touched < 0 ? data : { ...data, gears: data.gears.map((g, i) => (i === touched ? { ...g, size: ((g.size % 3) + 1) as Size } : g)) };
  }
  if (tool === "axle") {
    if (axles.length < data.axles.length) return { ...data, axles }; // a second tap takes it away
    if (data.axles.length >= LIMITS.maxAxles) return data;
    return { ...data, gears: data.gears.filter((_, i) => i !== index), axles: [...data.axles, { x: p.x, y: p.y }] };
  }
  if (old) {
    if (tool === old.kind) return tool === "fixed" || old.kind === "fixed" ? data : change({ ...old, spin: old.spin === 1 ? -1 : 1 });
    const { x, y, size } = old;
    if (tool === "fixed") return change({ x, y, size, kind: "fixed" });
    const next = change({ x, y, size, kind: tool, spin: old.kind === "fixed" ? 1 : old.spin });
    return tool === "drive" ? { ...next, gears: next.gears.map((g, i) => (i !== index && g.kind === "drive" ? { x: g.x, y: g.y, size: g.size, kind: "fixed" } : g)) } : next;
  }
  if (tool === "drive") {
    // There is only one drive: it moves here.
    const drive = data.gears.findIndex((g) => g.kind === "drive");
    if (drive >= 0) return { ...data, axles, gears: data.gears.map((g, i) => (i === drive ? { ...g, x: p.x, y: p.y } : g)) };
  }
  if (data.gears.length >= LIMITS.maxGears) return data;
  const gear = { x: p.x, y: p.y, size: 1 as Size };
  return { ...data, axles, gears: [...data.gears, tool === "fixed" ? { ...gear, kind: "fixed" } : { ...gear, kind: tool, spin: 1 }] };
}

export function resize(data: GearsData, width: number, height: number): GearsData {
  const inside = (p: Point) => inBounds(p, width, height);
  return { ...data, width, height, gears: data.gears.filter(inside), axles: data.axles.filter(inside) };
}

export const setStock = (data: GearsData, size: Size, count: number): GearsData =>
  data.stock[size - 1] === count ? data : { ...data, stock: data.stock.map((n, i) => (i === size - 1 ? count : n)) as GearsData["stock"] };

/** Every offset at which gears of these sizes mesh: straight, and for 2 and 3 also aslant (3-4-5). */
function offsets(a: Size, b: Size): Point[] {
  const d = a + b;
  const all: Point[] = [];
  for (let y = -d; y <= d; y++) for (let x = -d; x <= d; x++) if (x * x + y * y === d * d) all.push({ x, y });
  return all;
}

/** Tries a train of gears: some become axles, its ends the goals; then a few axles and gears too many. */
function draw(width: number, height: number, random: Random): GearsData | null {
  const train: (Gear & { parent: number })[] = [{ x: Math.floor(random() * width), y: Math.floor(random() * height), size: pick([1, 1, 2], random), parent: -1 }];
  const wanted = 4 + Math.floor(random() * Math.min(6, (width * height) / 9));
  const fitsIn = (g: Gear) => inBounds(g, width, height) && !train.some((t) => overlaps(t, g));
  for (let i = 0; i < 80 && train.length < wanted; i++) {
    const parent = random() < 0.7 ? train.length - 1 : Math.floor(random() * train.length);
    const size = pick([1, 1, 2, 2, 3] as const, random);
    const step = pick(offsets(train[parent]!.size, size), random);
    const gear = { x: train[parent]!.x + step.x, y: train[parent]!.y + step.y, size };
    if (fitsIn(gear) && train.filter((t) => meshes(t, gear)).length === 1) train.push({ ...gear, parent });
  }
  const ends = train.flatMap((_, i) => (i > 0 && !train.some((t) => t.parent === i) ? [i] : []));
  const spin = pick([1, -1] as const, random);
  const { spins } = run(train, 0, spin);
  const stock: GearsData["stock"] = [0, 0, 0];
  const gears: FixedGear[] = [];
  const axles: Point[] = [];
  train.forEach(({ x, y, size }, i) => {
    if (i === 0) gears.push({ x, y, size, kind: "drive", spin });
    else if (ends.includes(i)) gears.push({ x, y, size, kind: "goal", spin: spins[i] as 1 | -1 });
    else {
      axles.push({ x, y });
      stock[size - 1]!++;
    }
  });
  if (axles.length < 2) return null;
  const cells = shuffled(Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width) })), random);
  const extra = 2 + Math.floor(random() * 4);
  for (const p of cells) {
    if (axles.length >= Math.min(LIMITS.maxAxles, train.length - 1 - ends.length + extra)) break;
    // Not too close to others, so it can be tapped.
    if (!gears.some((g) => overlaps(g, { ...p, size: 1 })) && !axles.some((a) => Math.hypot(a.x - p.x, a.y - p.y) < 1.5)) axles.push(p);
  }
  for (let i = 0; i < 2; i++) stock[pick([0, 1, 2] as const, random)]!++;
  const order = [...axles].sort((a, b) => a.y - b.y || a.x - b.x); // tells nothing about which ones are needed
  return { width, height, gears, axles: order, stock: stock.map((n) => Math.min(n, LIMITS.maxStock)) as GearsData["stock"] };
}

/** A random board of this size; of several tries the one that needs the most gears. */
export function randomize(width: number, height: number, random: Random): GearsData | null {
  let best: GearsData | null = null;
  let most = 0;
  for (let i = 0; i < 24; i++) {
    const data = draw(width, height, random);
    if (!data || findProblems(data).length > 0) continue;
    const result = solve(data, { maxNodes: 2000 });
    if (result.status === "solved" && result.moves.length > most) [best, most] = [data, result.moves.length];
  }
  return best;
}

/** Nothing on the board but the drive; the size stays. */
export const clear = (data: GearsData): GearsData => ({ ...data, gears: data.gears.filter((g) => g.kind === "drive"), axles: [] });

