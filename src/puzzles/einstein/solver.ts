import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { analyze, chosenIn, initState } from "./logic.ts";
import type { EinsteinData, EinsteinMove, EinsteinState, Item } from "./logic.ts";

/** place = solution[category][value] */
export type Solution = number[][];

/** `order`: the values in the order in which logic finds their places; `guesses`: 0 = never had to try. */
export type Solutions = { found: Solution[]; guesses: number; order: Item[]; complete: boolean };

const single = (mask: number) => (mask & (mask - 1)) === 0;

/**
 * Up to two arrangements that fit all clues. Every value keeps the set of places still possible (bits); the clues and
 * "one value per place" narrow them down until nothing changes, then the value with the fewest places is tried.
 */
export function solutions(data: Pick<EinsteinData, "places" | "categories" | "clues">, maxGuesses = 3000): Solutions {
  const { places: n, clues } = data;
  const full = (1 << n) - 1;
  const start = data.categories.flatMap(() => Array<number>(n).fill(full));
  const at = ([category, value]: Item) => category * n + value;
  const found: number[][] = [];
  const order: number[] = [];
  let guesses = 0;
  let complete = true;

  const narrow = (masks: number[]): boolean => {
    for (let changed = true; changed; ) {
      changed = false;
      const keep = (i: number, mask: number): boolean => {
        const next = masks[i]! & mask;
        if (next === masks[i]) return next !== 0;
        masks[i] = next;
        changed = true;
        if (next !== 0 && single(next) && guesses === 0) order.push(i);
        return next !== 0;
      };
      for (const clue of clues) {
        const a = at(clue.a);
        if ("place" in clue) {
          if (!keep(a, clue.kind === "at" ? 1 << clue.place : ~(1 << clue.place))) return false;
          continue;
        }
        const b = at(clue.b);
        const [ma, mb] = [masks[a]!, masks[b]!];
        let ok = true;
        if (clue.kind === "same") ok = keep(a, mb) && keep(b, ma);
        else if (clue.kind === "apart") ok = (!single(mb) || keep(a, ~mb)) && (!single(ma) || keep(b, ~ma));
        else if (clue.kind === "next") ok = keep(a, (mb << 1) | (mb >> 1)) && keep(b, (ma << 1) | (ma >> 1));
        else if (clue.kind === "left") ok = keep(a, mb >> 1) && keep(b, ma << 1);
        // before: left of the last place of b, and right of the first place of a
        else ok = keep(a, (1 << (31 - Math.clz32(mb))) - 1) && keep(b, ~((ma & -ma) * 2 - 1));
        if (!ok || (a === b && clue.kind !== "same")) return false;
      }
      for (let c = 0; c < masks.length; c += n) {
        for (let v = 0; v < n; v++) {
          if (!single(masks[c + v]!)) continue;
          for (let other = 0; other < n; other++) if (other !== v && !keep(c + other, ~masks[c + v]!)) return false;
        }
        for (let place = 0; place < n; place++) {
          const able = Array.from({ length: n }, (_, v) => v).filter((v) => masks[c + v]! & (1 << place));
          if (able.length === 0) return false;
          if (able.length === 1 && !keep(c + able[0]!, 1 << place)) return false;
        }
      }
    }
    return true;
  };

  const search = (masks: number[]) => {
    if (found.length > 1 || !complete || !narrow(masks)) return;
    let best = -1;
    let fewest = 99;
    for (const [i, mask] of masks.entries()) {
      const count = mask.toString(2).replaceAll("0", "").length;
      if (count > 1 && count < fewest) [best, fewest] = [i, count];
    }
    if (best < 0) {
      found.push(masks);
      return;
    }
    for (let place = 0; place < n; place++) {
      if (!(masks[best]! & (1 << place))) continue;
      if (++guesses > maxGuesses) {
        complete = false;
        return;
      }
      const next = [...masks];
      next[best] = 1 << place;
      search(next);
    }
  };
  search(start);

  const item = (i: number): Item => [Math.floor(i / n), i % n];
  const rest = start.map((_, i) => i).filter((i) => !order.includes(i));
  return {
    found: found.map((masks) => data.categories.map((_, c) => masks.slice(c * n, c * n + n).map((mask) => 31 - Math.clz32(mask)))),
    guesses,
    order: [...order, ...rest].map(item),
    complete,
  };
}

/** Wrong cells first, then the missing ones in the order in which they can be deduced. */
export function solve(data: EinsteinData, _limits: SolveLimits, from: EinsteinState = initState(data)): SolveResult<EinsteinMove> {
  const { found, order, complete } = analyze(data);
  const solution = found[0];
  if (!solution) return { status: complete ? "unsolvable" : "aborted" };
  const moves = order
    .map(([category, value]) => ({ category, value, place: solution[category]![value]!, mark: "o" as const }))
    .filter((m) => chosenIn(data, from, m.category, m.place) !== m.value);
  const wrong = moves.filter((m) => chosenIn(data, from, m.category, m.place) >= 0);
  return { status: "solved", moves: [...wrong, ...moves.filter((m) => !wrong.includes(m))] };
}

/** By the size of the table, and whether one has to suppose something somewhere. */
export function measure(data: EinsteinData): Level {
  const large = data.places * data.categories.length > 12;
  const supposing = analyze(data).guesses > 0;
  return large && supposing ? 3 : large || supposing ? 2 : 1;
}
