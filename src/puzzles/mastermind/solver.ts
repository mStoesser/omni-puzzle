import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { initState, signsOf } from "./logic.ts";
import type { MastermindData, MastermindMove, MastermindState, Try } from "./logic.ts";

/**
 * All codes that fit the tries, at most `max`, in the order of the signs. Places are filled one after another; a start
 * that already has too many matches with a try, or can no longer get enough, is given up. At most 100 000 codes, so it
 * always ends. `may`: which signs (bits) are still possible per place.
 */
export function candidates(data: MastermindData, tries: readonly Try[] = data.tries, max = Infinity, may?: readonly number[]): string[] {
  const all = signsOf(data);
  const { length, repeats } = data;
  const rows = tries.map((t) => ({
    code: [...t.code].map((c) => all.indexOf(c)),
    counts: [...all].map((c) => [...t.code].filter((d) => d === c).length),
    right: t.right,
    common: t.right + t.near,
  }));
  const found: string[] = [];
  const used = Array<number>(all.length).fill(0);
  const right = rows.map(() => 0);
  const common = rows.map(() => 0);
  const fill = (at: number, code: string) => {
    if (at === length) return void found.push(code);
    const rest = length - at - 1;
    for (let sign = 0; sign < all.length && found.length < max; sign++) {
      if ((!repeats && used[sign]! > 0) || (may && !(may[at]! & (1 << sign)))) continue;
      let ok = true;
      for (const [i, row] of rows.entries()) {
        if (row.code[at] === sign) right[i]!++;
        if (used[sign]! < row.counts[sign]!) common[i]!++;
        if (right[i]! > row.right || right[i]! + rest < row.right || common[i]! > row.common || common[i]! + rest < row.common) ok = false;
      }
      used[sign]!++;
      if (ok) fill(at + 1, code + all[sign]);
      used[sign]!--;
      for (const [i, row] of rows.entries()) {
        if (row.code[at] === sign) right[i]!--;
        if (used[sign]! < row.counts[sign]!) common[i]!--;
      }
    }
  };
  fill(0, "");
  return found;
}

const known = new WeakMap<MastermindData, string[]>();

/** One or two codes that fit, or none. Cached per data object. */
export function analyze(data: MastermindData): string[] {
  let found = known.get(data);
  if (!found) known.set(data, (found = candidates(data, data.tries, 2)));
  return found;
}

/** Wrong places first, then the open ones. */
export function solve(data: MastermindData, _limits: SolveLimits, from: MastermindState = initState(data)): SolveResult<MastermindMove> {
  const [code] = analyze(data);
  if (code === undefined) return { status: "unsolvable" };
  const moves = [...code].map((sign, at) => ({ at, sign })).filter(({ at, sign }) => from.entry[at] !== sign);
  const wrong = moves.filter(({ at }) => from.entry[at] !== ".");
  return { status: "solved", moves: [...wrong, ...moves.filter((m) => !wrong.includes(m))] };
}

/** Whether looking at one try at a time (and noting what is ruled out where) leads to the code. */
function falls(data: MastermindData): boolean {
  const all = signsOf(data);
  const may = Array<number>(data.length).fill((1 << all.length) - 1);
  for (let changed = true; changed; ) {
    changed = false;
    for (const t of data.tries) {
      const seen = Array<number>(data.length).fill(0);
      for (const code of candidates(data, [t], Infinity, may)) for (let p = 0; p < data.length; p++) seen[p]! |= 1 << all.indexOf(code[p]!);
      for (let p = 0; p < data.length; p++) {
        if (seen[p] === may[p]) continue;
        may[p] = seen[p]!;
        changed = true;
      }
    }
  }
  return may.every((mask) => (mask & (mask - 1)) === 0);
}

const MANY = 1500;

/** One level more for many possible codes, and one if tries have to be compared with each other. */
export function measure(data: MastermindData): Level {
  let codes = 1;
  for (let i = 0; i < data.length; i++) codes *= data.repeats ? data.signs : data.signs - i;
  return (1 + Number(codes > MANY) + Number(!falls(data))) as Level;
}
