// Solver for digits with arithmetic (since M73): KenKen cages and Kakuro sums. Works with the digits still possible
// per cell, as bits (1 << digit).

export type Op = "+" | "-" | "*" | "/";

/** Cells that all hold different digits; `full`: every digit appears, so each one needs a place. */
export type Unit = { cells: readonly number[]; full: boolean };
/** Cells whose digits give a result, in any order: a sum, a product, a difference or a ratio (the last two for two cells). */
export type Group = { cells: readonly number[]; op: Op; target: number };

export type DigitPuzzle = {
  max: number;
  /** Digits possible at the start per cell; 0 = no digit goes here. */
  start: readonly number[];
  units: readonly Unit[];
  groups: readonly Group[];
};

export const bitsUpTo = (max: number) => (1 << (max + 1)) - 2;
const isSingle = (bits: number) => (bits & (bits - 1)) === 0;
export const digitOf = (bit: number) => 31 - Math.clz32(bit);
export const countBits = (bits: number) => {
  let n = 0;
  for (; bits !== 0; bits &= bits - 1) n++;
  return n;
};

type Prepared = { puzzle: DigitPuzzle; unitsOf: number[][]; clashes: boolean[][][]; distinct: boolean[] };

function prepare(puzzle: DigitPuzzle): Prepared {
  const unitsOf: number[][] = puzzle.start.map(() => []);
  puzzle.units.forEach((u, i) => u.cells.forEach((c) => unitsOf[c]!.push(i)));
  const clashes = puzzle.groups.map((g) => g.cells.map((a) => g.cells.map((b) => a !== b && unitsOf[a]!.some((u) => unitsOf[b]!.includes(u)))));
  return { puzzle, unitsOf, clashes, distinct: clashes.map((rows) => rows.every((row, i) => row.every((c, j) => c || i === j))) };
}

/** Digits per cell that appear in at least one way to reach the target; null if there is none. */
function supports({ puzzle, clashes, distinct }: Prepared, group: number, possible: readonly number[]): number[] | null {
  const { cells, op, target } = puzzle.groups[group]!;
  const n = cells.length;
  const max = puzzle.max;
  if (op === "+" && distinct[group] && n > 3) return sums(cells.map((c) => possible[c]!), target, max);
  const out = new Array<number>(n).fill(0);
  const chosen = new Array<number>(n).fill(0);
  const clash = clashes[group]!;
  const go = (i: number, acc: number): boolean => {
    if (i === n) {
      if (acc !== target) return false;
      for (let k = 0; k < n; k++) out[k]! |= 1 << chosen[k]!;
      return true;
    }
    let any = false;
    for (let bits = possible[cells[i]!]!; bits !== 0; bits &= bits - 1) {
      const d = digitOf(bits & -bits);
      let next: number;
      if (op === "+") {
        next = acc + d;
        const rest = n - i - 1;
        if (next + rest > target || next + rest * max < target) continue;
      } else if (op === "*") {
        next = i === 0 ? d : acc * d;
        if (target % next !== 0) continue;
      } else if (i === 0) next = d;
      else next = op === "-" ? Math.abs(acc - d) : Math.max(acc, d) / Math.min(acc, d);
      if (clash[i]!.some((c, k) => c && k < i && chosen[k] === d)) continue;
      chosen[i] = d;
      if (go(i + 1, next)) any = true;
    }
    return any;
  };
  return go(0, 0) ? out : null;
}

/** The same for a sum of different digits, by the set of digits used: fast for long rows. */
function sums(possible: readonly number[], target: number, max: number): number[] | null {
  const n = possible.length;
  const size = 1 << (max + 1);
  const sumOf = (set: number) => {
    let sum = 0;
    for (let b = set; b !== 0; b &= b - 1) sum += digitOf(b & -b);
    return sum;
  };
  const layers: Set<number>[] = [new Set([0])];
  for (let i = 0; i < n; i++) {
    const next = new Set<number>();
    for (const set of layers[i]!) for (let b = possible[i]! & ~set; b !== 0; b &= b - 1) next.add(set | (b & -b));
    layers.push(next);
  }
  const out = new Array<number>(n).fill(0);
  let good = new Set([...layers[n]!].filter((set) => set < size && sumOf(set) === target));
  if (good.size === 0) return null;
  for (let i = n - 1; i >= 0; i--) {
    const before = new Set<number>();
    for (const set of good) {
      for (let b = possible[i]! & set; b !== 0; b &= b - 1) {
        const bit = b & -b;
        if (!layers[i]!.has(set & ~bit)) continue;
        out[i]! |= bit;
        before.add(set & ~bit);
      }
    }
    good = before;
  }
  return out;
}

/** Narrows the possible digits as far as single rules allow; false = contradiction. */
function propagate(p: Prepared, possible: number[]): boolean {
  const { units, groups } = p.puzzle;
  for (let changed = true; changed; ) {
    changed = false;
    for (const { cells, full } of units) {
      let once = 0;
      let more = 0;
      for (const c of cells) {
        const bits = possible[c]!;
        if (bits === 0) return false;
        more |= once & bits;
        once |= bits;
        if (!isSingle(bits)) continue;
        for (const other of cells) {
          if (other === c || (possible[other]! & bits) === 0) continue;
          possible[other]! &= ~bits;
          if (possible[other] === 0) return false;
          changed = true;
        }
      }
      if (!full) continue;
      if (once !== bitsUpTo(p.puzzle.max)) return false;
      const unique = once & ~more;
      for (const c of cells) {
        const bits = possible[c]! & unique;
        if (bits === 0 || possible[c] === bits) continue;
        if (!isSingle(bits)) return false;
        possible[c] = bits;
        changed = true;
      }
    }
    for (let g = 0; g < groups.length; g++) {
      const allowed = supports(p, g, possible);
      if (!allowed) return false;
      groups[g]!.cells.forEach((c, i) => {
        const bits = possible[c]! & allowed[i]!;
        if (bits !== possible[c]) {
          possible[c] = bits;
          changed = true;
        }
      });
    }
  }
  return possible.every((bits, c) => bits !== 0 || p.puzzle.start[c] === 0);
}

const done = (possible: readonly number[]) => possible.every(isSingle);
/** Digits as text, "." where none goes. */
const text = (possible: readonly number[]) => possible.map((b) => (b === 0 ? "." : digitOf(b))).join("");

export type DigitAnalysis = { status: "unique" | "ambiguous" | "unsolvable" | "too-hard"; solutions: string[] };

/** Looks for up to two solutions. */
export function solveDigits(puzzle: DigitPuzzle, maxNodes = 600): DigitAnalysis {
  const p = prepare(puzzle);
  const solutions: string[] = [];
  let nodes = 0;
  const search = (possible: number[]) => {
    if (solutions.length > 1 || ++nodes > maxNodes || !propagate(p, possible)) return;
    if (done(possible)) {
      solutions.push(text(possible));
      return;
    }
    let cell = -1;
    let few = 99;
    possible.forEach((bits, c) => {
      const n = countBits(bits);
      if (n > 1 && n < few) [cell, few] = [c, n];
    });
    for (let bits = possible[cell]!; bits !== 0; bits &= bits - 1) {
      const next = [...possible];
      next[cell] = bits & -bits;
      search(next);
    }
  };
  search([...puzzle.start]);
  return { status: solutions.length > 1 ? "ambiguous" : nodes > maxNodes ? "too-hard" : solutions.length === 1 ? "unique" : "unsolvable", solutions };
}

/** The digits still possible per cell once the single rules are used up; null if they contradict each other. */
export function possibleDigits(puzzle: DigitPuzzle): number[] | null {
  const possible = [...puzzle.start];
  return propagate(prepare(puzzle), possible) ? possible : null;
}

/** How many digits one has to try and see fail; 0 = the single rules are enough, Infinity = even that does not help. */
export function digitSteps(puzzle: DigitPuzzle): number {
  const p = prepare(puzzle);
  const possible = [...puzzle.start];
  propagate(p, possible);
  let steps = 0;
  for (let changed = true; changed && !done(possible); ) {
    changed = false;
    for (let c = 0; c < possible.length; c++) {
      if (isSingle(possible[c]!)) continue;
      for (let bits = possible[c]!; bits !== 0; bits &= bits - 1) {
        const bit = bits & -bits;
        const test = [...possible];
        test[c] = bit;
        if (propagate(p, test)) continue;
        possible[c]! &= ~bit;
        propagate(p, possible);
        steps++;
        changed = true;
        break;
      }
    }
  }
  return done(possible) ? steps : Infinity;
}

/**
 * Cells in an order a player could find their digits: always one that is certain by now, else the one with the fewest
 * digits left. `known`: digits already entered, "." = empty.
 */
export function orderOf(puzzle: DigitPuzzle, known: string, solution: string): number[] {
  const p = prepare(puzzle);
  const possible = puzzle.start.map((bits, c) => (known[c] === "." || bits === 0 ? bits : 1 << Number(known[c])));
  const open = new Set([...known].flatMap((c, i) => (c === "." && puzzle.start[i] !== 0 ? [i] : [])));
  const order: number[] = [];
  while (open.size > 0) {
    propagate(p, possible);
    let best = -1;
    for (const c of open) if (best < 0 || countBits(possible[c]!) < countBits(possible[best]!)) best = c;
    order.push(best);
    open.delete(best);
    possible[best] = 1 << Number(solution[best]);
  }
  return order;
}
