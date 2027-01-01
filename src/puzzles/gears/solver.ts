import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { SIZES, applyMove, initState, meshes, overlaps, run } from "./logic.ts";
import type { Gear, GearsData, GearsMove, GearsState, Size } from "./logic.ts";

/** What a search step keeps: the gears that hang on the drive, per axle; "0" = none. */
type Found = { status: "solved"; placed: string } | { status: "unsolvable" | "aborted" };

/**
 * The gears that differ least from `from`. Grows the train that hangs on the drive gear by gear, cheapest first; a train
 * that jams or turns a goal the wrong way never gets better, so it is given up. Gears of `from` beside the train stay
 * where they are if they neither overlap nor mesh with it.
 */
function search(data: GearsData, from: string, maxNodes: number): Found {
  const { axles, gears: fixed, stock } = data;
  const drive = fixed.findIndex((g) => g.kind === "drive");
  const spin = fixed.map((g) => (g.kind === "drive" ? g.spin : 0)).find((s) => s !== 0) ?? 1;
  const gearAt = (i: number, size: string): Gear => ({ ...axles[i]!, size: Number(size) as Size });
  const free = axles.flatMap((p, axle) => SIZES.flatMap((size) => (stock[size - 1]! > 0 && !fixed.some((g) => overlaps(g, { ...p, size })) ? [{ axle, size: String(size), gear: { ...p, size } }] : [])));

  /** Axles that have to change, and with `whole` also gears beside the train that would mesh with it. */
  const costOf = (placed: string, whole: boolean): number => {
    const train = [...placed].flatMap((s, i) => (s === "0" ? [] : [gearAt(i, s)]));
    return [...placed].reduce((cost, s, i) => {
      if (s !== "0") return cost + Number(from[i] !== s);
      if (from[i] === "0") return cost;
      const gear = gearAt(i, from[i]!);
      return cost + Number(train.some((g) => overlaps(g, gear) || (whole && meshes(g, gear))) || (whole && fixed.some((g, f) => meshes(g, gear) && turning(placed).spins[f] !== 0)));
    }, 0);
  };
  const turning = (placed: string) => run([...fixed, ...[...placed].flatMap((s, i) => (s === "0" ? [] : [gearAt(i, s)]))], drive, spin);

  const buckets: { placed: string; done: boolean }[][] = [];
  const seen = new Set<string>();
  const push = (placed: string, done: boolean) => {
    (buckets[costOf(placed, done)] ??= []).push({ placed, done });
  };
  const start = "0".repeat(axles.length);
  push(start, false);
  seen.add(start);
  let nodes = 0;
  for (let cost = 0; cost < buckets.length; cost++) {
    for (let item; (item = buckets[cost]?.pop()); ) {
      const { placed, done } = item;
      if (done) return { status: "solved", placed: [...placed].map((s, i) => (s !== "0" || beside(placed, i) ? (s !== "0" ? s : from[i]!) : "0")).join("") };
      if (++nodes > maxNodes) return { status: "aborted" };
      const { spins, jams } = turning(placed);
      if (jams.length > 0 || fixed.some((g, i) => g.kind === "goal" && spins[i] !== 0 && spins[i] !== g.spin)) continue;
      if (fixed.every((g, i) => g.kind !== "goal" || spins[i] !== 0)) push(placed, true);
      const present = [...fixed, ...[...placed].flatMap((s, i) => (s === "0" ? [] : [gearAt(i, s)]))];
      for (const { axle, size, gear } of free) {
        if (placed[axle] !== "0" || present.some((g) => overlaps(g, gear)) || !present.some((g, i) => spins[i] !== 0 && meshes(g, gear))) continue;
        if ([...placed].filter((s) => s === size).length >= stock[Number(size) - 1]!) continue;
        const next = placed.slice(0, axle) + size + placed.slice(axle + 1);
        if (seen.has(next)) continue;
        seen.add(next);
        push(next, false);
      }
    }
  }
  return { status: "unsolvable" };

  /** Whether the gear that lies on this axle can stay although the train does not use it. */
  function beside(placed: string, i: number): boolean {
    if (from[i] === "0") return false;
    const gear = gearAt(i, from[i]!);
    const { spins } = turning(placed);
    return ![...fixed, ...[...placed].flatMap((s, j) => (s === "0" ? [] : [gearAt(j, s)]))].some((g, j) => overlaps(g, gear) || (spins[j] !== 0 && meshes(g, gear)));
  }
}

/** Fewest gears from the start. From a running attempt: what is in the way first, then the missing ones from the drive on. */
export function solve(data: GearsData, limits: SolveLimits, from: GearsState = initState(data)): SolveResult<GearsMove> {
  let found = search(data, from.placed, limits.maxNodes);
  if (found.status !== "solved") return { status: found.status };
  let { placed } = found;
  // Gears that stay may use up the stock the train needs; then only the train counts.
  if (data.stock.some((n, i) => [...placed].filter((s) => s === String(i + 1)).length > n)) {
    found = search(data, initState(data).placed, limits.maxNodes);
    if (found.status !== "solved") return { status: found.status };
    placed = found.placed;
  }
  const moves: GearsMove[] = [];
  let state = from;
  const go = (axle: number, size: string): boolean => {
    const move = { axle, size: Number(size) as GearsMove["size"] };
    const next = applyMove(data, state, move);
    if (!next) return false;
    moves.push(move);
    state = next;
    return true;
  };
  const open = () => [...placed].flatMap((size, axle) => (state.placed[axle] === size ? [] : [{ axle, size }]));
  for (const { axle, size } of open()) if (size === "0") go(axle, size);
  for (let rest = open(); rest.length > 0; rest = open()) {
    // Two gears that change places need one taken off in between.
    if (!order(data, rest).some(({ axle, size }) => go(axle, size))) go(rest.find(({ axle }) => state.placed[axle] !== "0")!.axle, "0");
  }
  return { status: "solved", moves };
}

/** Nearest to the drive first, so hints grow the train from there. */
function order<T extends { axle: number }>(data: GearsData, list: readonly T[]): T[] {
  const drive = data.gears.find((g) => g.kind === "drive")!;
  const far = ({ axle }: T) => Math.hypot(data.axles[axle]!.x - drive.x, data.axles[axle]!.y - drive.y);
  return [...list].sort((a, b) => far(a) - far(b));
}
