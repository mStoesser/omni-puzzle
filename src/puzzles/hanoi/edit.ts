import type { Random } from "../../core/random.ts";
import { LIMITS, place } from "./logic.ts";
import type { HanoiData, Position } from "./logic.ts";
import { solve } from "./solver.ts";

export type Side = "start" | "goal";

/** Puts a disc on a peg in the start or the goal. Same object if nothing changes. */
export const putDisc = (data: HanoiData, side: Side, disc: number, peg: number): HanoiData =>
  data[side][disc] === undefined || data[side][disc] === String(peg) || peg < 0 || peg >= data.pegs ? data : { ...data, [side]: place(data[side], disc, peg) };

/** More discs come below the others, on the peg of the largest one; fewer take away the largest. */
export function setDiscs(data: HanoiData, count: number): HanoiData {
  if (count < LIMITS.minDiscs || count > LIMITS.maxDiscs) return data;
  const fit = (discs: Position) => discs.slice(0, count).padEnd(count, discs.at(-1)!);
  return { ...data, start: fit(data.start), goal: fit(data.goal) };
}

/** Discs on a peg that is taken away move to the last one left. */
export function setPegs(data: HanoiData, pegs: number): HanoiData {
  if (pegs < LIMITS.minPegs || pegs > LIMITS.maxPegs) return data;
  const fit = (discs: Position) => [...discs].map((p) => Math.min(Number(p), pegs - 1)).join("");
  return { pegs, start: fit(data.start), goal: fit(data.goal) };
}

/** The puzzle as everybody knows it: the whole tower from the first peg to the last. */
export const classic = (data: HanoiData): HanoiData => ({ ...data, start: "0".repeat(data.start.length), goal: String(data.pegs - 1).repeat(data.start.length) });

/** Random start and goal; the longest way of a few tries. */
export function randomize(data: HanoiData, random: Random): HanoiData {
  const position = () => Array.from(data.start, () => Math.floor(random() * data.pegs)).join("");
  let best = data;
  let length = 0;
  for (let i = 0; i < 6; i++) {
    const next = { ...data, start: position(), goal: position() };
    const result = solve(next, { maxNodes: 40_000 });
    if (result.status === "solved" && result.moves.length > length) [best, length] = [next, result.moves.length];
  }
  return best;
}
