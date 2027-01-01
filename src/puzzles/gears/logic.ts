import type { Point } from "../../core/grid.ts";

// Gears: gears of three sizes are put on free axles until the driven gear turns every goal the right way. Two gears
// mesh when their distance is exactly the sum of their radii (in cells), and then turn against each other. An odd ring
// of gears jams. Gears may cover free axles, but never touch each other's insides.

export type Size = 1 | 2 | 3; // the radius in cells
/** 1 = clockwise, -1 = counterclockwise. */
export type Spin = 1 | -1;
export type Gear = { x: number; y: number; size: Size };
export type FixedGear = Gear & { kind: "drive" | "goal"; spin: Spin } | Gear & { kind: "fixed" };

export type GearsData = {
  width: number;
  height: number;
  /** Gears that are there from the start. `spin`: how the drive turns, and how the goals have to. */
  gears: FixedGear[];
  axles: Point[];
  /** How many gears of size 1, 2 and 3 the player has. */
  stock: [number, number, number];
};

/** Per axle the size of its gear, "0" = none. */
export type GearsState = { placed: string };
/** `size: 0` takes the gear off. */
export type GearsMove = { axle: number; size: 0 | Size };

export const SIZES: readonly Size[] = [1, 2, 3];
export const LIMITS = { minSize: 3, maxSize: 10, maxGears: 12, maxAxles: 14, maxStock: 6 } as const;

const distance2 = (a: Point, b: Point) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;
export const meshes = (a: Gear, b: Gear): boolean => distance2(a, b) === (a.size + b.size) ** 2;
export const overlaps = (a: Gear, b: Gear): boolean => distance2(a, b) < (a.size + b.size) ** 2;

/** All gears on the board: first those of the puzzle, then the player's in the order of the axles. */
export function gearsOn(data: GearsData, state: GearsState): Gear[] {
  return [...data.gears, ...data.axles.flatMap((p, i) => (state.placed[i] === "0" ? [] : [{ ...p, size: Number(state.placed[i]) as Size }]))];
}

/** How each gear would turn (0 = not at all), and the pairs that work against each other. */
export type Run = { spins: (Spin | 0)[]; jams: [number, number][] };

export function run(gears: readonly Gear[], drive: number, spin: Spin): Run {
  const spins: (Spin | 0)[] = gears.map(() => 0);
  const jams: [number, number][] = [];
  if (drive < 0) return { spins, jams };
  spins[drive] = spin;
  const queue = [drive];
  for (const i of queue) {
    gears.forEach((other, j) => {
      if (j === i || !meshes(gears[i]!, other)) return;
      if (spins[j] === 0) {
        spins[j] = spins[i] === 1 ? -1 : 1;
        queue.push(j);
      } else if (spins[j] === spins[i] && i < j) jams.push([i, j]);
    });
  }
  return { spins, jams };
}

export function runState(data: GearsData, state: GearsState): Run {
  const drive = data.gears.findIndex((g) => g.kind === "drive");
  const gear = data.gears[drive];
  return run(gearsOn(data, state), drive, gear?.kind === "drive" ? gear.spin : 1);
}

export const initState = (data: GearsData): GearsState => ({ placed: "0".repeat(data.axles.length) });

/** Gears of a size not on the board yet. */
export const leftOf = (data: GearsData, state: GearsState, size: Size): number => data.stock[size - 1]! - [...state.placed].filter((c) => c === String(size)).length;

/** Whether a gear has room on an axle; one that is there already would be replaced. */
export function hasRoom(data: GearsData, state: GearsState, axle: number, size: Size): boolean {
  const gear = { ...data.axles[axle]!, size };
  return !data.gears.some((g) => overlaps(g, gear)) && !data.axles.some((p, i) => i !== axle && state.placed[i] !== "0" && overlaps({ ...p, size: Number(state.placed[i]) as Size }, gear));
}

export function applyMove(data: GearsData, state: GearsState, move: GearsMove): GearsState | null {
  const { axle, size } = move;
  if (!Number.isInteger(axle) || axle < 0 || axle >= data.axles.length || ![0, 1, 2, 3].includes(size) || state.placed[axle] === String(size)) return null;
  if (size !== 0 && (leftOf(data, state, size) <= 0 || !hasRoom(data, state, axle, size))) return null;
  return { placed: state.placed.slice(0, axle) + size + state.placed.slice(axle + 1) };
}

export function isSolved(data: GearsData, state: GearsState): boolean {
  const { spins, jams } = runState(data, state);
  return jams.length === 0 && data.gears.every((g, i) => g.kind !== "goal" || spins[i] === g.spin);
}

export type ProblemCode = "no-drive" | "no-goal" | "no-axle" | "no-stock" | "overlap" | "blocked" | "solved" | "jammed";

/** `at`: the cells it is about. */
export function findProblems(data: GearsData): { code: ProblemCode; at: Point[] }[] {
  const problems: { code: ProblemCode; at: Point[] }[] = [];
  const add = (code: ProblemCode, at: Point[] = []) => problems.push({ code, at });
  const { gears, axles } = data;
  if (!gears.some((g) => g.kind === "drive")) add("no-drive");
  if (!gears.some((g) => g.kind === "goal")) add("no-goal");
  if (axles.length === 0) add("no-axle");
  if (data.stock.every((n) => n === 0)) add("no-stock");
  const over = gears.filter((a) => gears.some((b) => a !== b && overlaps(a, b)));
  if (over.length > 0) add("overlap", over);
  // An axle where not even the smallest gear has room is no use and would lie below a gear.
  const blocked = axles.filter((p) => gears.some((g) => overlaps(g, { ...p, size: 1 })));
  if (blocked.length > 0) add("blocked", blocked);
  if (problems.length > 0) return problems;
  const start = initState(data);
  if (runState(data, start).jams.length > 0) add("jammed");
  else if (isSolved(data, start)) add("solved");
  return problems;
}

const isCount = (value: unknown, min: number, max: number): value is number => Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

export function parseDraft(raw: unknown): GearsData {
  const { width, height, gears, axles, stock } = (raw ?? {}) as Record<string, unknown>;
  if (!isCount(width, LIMITS.minSize, LIMITS.maxSize) || !isCount(height, LIMITS.minSize, LIMITS.maxSize)) throw new Error("gears: bad size");
  if (!Array.isArray(gears) || gears.length > LIMITS.maxGears || !Array.isArray(axles) || axles.length > LIMITS.maxAxles) throw new Error("gears: bad lists");
  if (!Array.isArray(stock) || stock.length !== 3 || !stock.every((n) => isCount(n, 0, LIMITS.maxStock))) throw new Error("gears: bad stock");
  const taken = new Set<string>();
  const point = (value: unknown): Point => {
    const { x, y } = (value ?? {}) as Record<string, unknown>;
    if (!isCount(x, 0, width - 1) || !isCount(y, 0, height - 1) || taken.has(`${x},${y}`)) throw new Error("gears: bad place");
    taken.add(`${x},${y}`);
    return { x, y };
  };
  const fixed = gears.map((g: unknown): FixedGear => {
    const { kind, size, spin } = (g ?? {}) as Record<string, unknown>;
    if (!isCount(size, 1, 3)) throw new Error("gears: bad gear");
    const gear = { ...point(g), size: size as Size };
    if (kind === "fixed") return { ...gear, kind };
    if ((kind !== "drive" && kind !== "goal") || (spin !== 1 && spin !== -1)) throw new Error("gears: bad gear");
    return { ...gear, kind, spin };
  });
  if (fixed.filter((g) => g.kind === "drive").length > 1) throw new Error("gears: two drives");
  return { width, height, gears: fixed, axles: axles.map(point), stock: [...stock] as GearsData["stock"] };
}

export function validate(raw: unknown): GearsData {
  const data = parseDraft(raw);
  const [problem] = findProblems(data);
  if (problem) throw new Error(`gears: ${problem.code}`);
  return data;
}

export const createDefault = (): GearsData => ({
  width: 7,
  height: 5,
  gears: [{ x: 1, y: 2, size: 1, kind: "drive", spin: 1 }, { x: 6, y: 2, size: 1, kind: "goal", spin: 1 }],
  axles: [],
  stock: [1, 1, 0],
});
