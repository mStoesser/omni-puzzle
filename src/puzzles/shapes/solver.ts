import type { Level } from "../../core/difficulty.ts";
import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { covered, initState, replaced, shapeOf, turnsOf } from "./logic.ts";
import type { Placement, ShapesData, ShapesMove, ShapesState } from "./logic.ts";

type Budget = { nodes: number };
type Option = { shape: number; at: Placement; cells: number[] };

/** Every way to lay each different piece into the empty figure. */
function optionsOf(data: ShapesData, kinds: readonly string[]): Option[] {
  const options: Option[] = [];
  kinds.forEach((piece, shape) => {
    const index = data.pieces.indexOf(piece);
    for (const turn of turnsOf(piece, data.flip)) {
      const { width, height } = shapeOf(piece, turn);
      for (let y = 0; y + height <= data.figure.length; y++) {
        for (let x = 0; x + width <= data.figure[0]!.length; x++) {
          const cells = covered(data, index, { x, y, turn });
          if (cells) options.push({ shape, at: { x, y, turn }, cells });
        }
      }
    }
  });
  return options;
}

/**
 * Exact cover: fills what `kept` leaves free with the other pieces. Always goes on at the cell with the fewest ways left
 * to cover it. Pieces of the same form are interchangeable, so they are counted and not tried one by one.
 * null = impossible, or the budget ran out (nodes < 0).
 */
function fill(data: ShapesData, kept: readonly (Placement | null)[], budget: Budget): Placement[] | null {
  const kinds = [...new Set(data.pieces)];
  const options = optionsOf(data, kinds);
  const cellTotal = data.figure.length * data.figure[0]!.length;
  const free = new Set([...data.figure.join("")].flatMap((c, i) => (c === "#" ? [i] : [])));
  const left = kinds.map((kind) => data.pieces.filter((p) => p === kind).length);
  const over: number[][] = Array.from({ length: cellTotal }, () => []); // options over each cell
  const ofShape: number[][] = kinds.map(() => []);
  options.forEach((o, i) => {
    ofShape[o.shape]!.push(i);
    for (const c of o.cells) over[c]!.push(i);
  });
  const blocked = new Uint16Array(options.length); // reasons why an option is out
  const ways = over.map((list) => list.length);

  const block = (list: readonly number[], by: 1 | -1) => {
    for (const i of list) {
      const before = blocked[i]!;
      blocked[i] = before + by;
      if (before === 0 || before + by === 0) for (const c of options[i]!.cells) ways[c]! -= by;
    }
  };
  const take = (shape: number, cells: readonly number[]) => {
    for (const c of cells) {
      free.delete(c);
      block(over[c]!, 1);
    }
    if (--left[shape]! === 0) block(ofShape[shape]!, 1);
  };
  const giveBack = (shape: number, cells: readonly number[]) => {
    if (left[shape]!++ === 0) block(ofShape[shape]!, -1);
    for (const c of cells) {
      block(over[c]!, -1);
      free.add(c);
    }
  };

  kept.forEach((at, i) => at && take(kinds.indexOf(data.pieces[i]!), covered(data, i, at)!));

  const chosen: Option[] = [];
  const search = (): boolean => {
    let best = -1;
    for (const c of free) if (best < 0 || ways[c]! < ways[best]!) best = c;
    if (best < 0) return true;
    if (ways[best] === 0) return false;
    for (const i of over[best]!) {
      if (blocked[i]) continue;
      if (--budget.nodes < 0) return false;
      const option = options[i]!;
      take(option.shape, option.cells);
      chosen.push(option);
      if (search()) return true;
      chosen.pop();
      giveBack(option.shape, option.cells);
    }
    return false;
  };
  if (!search()) return null;

  // Hand the places out to the pieces of each form.
  const places = kinds.map((_, shape) => chosen.filter((o) => o.shape === shape).map((o) => o.at));
  return data.pieces.map((p, i) => kept[i] ?? places[kinds.indexOf(p)]!.pop()!);
}

/** Keeps the pieces that already lie well; takes back as few as it finds, then lays the missing ones, large ones first. */
export function solve(data: ShapesData, limits: SolveLimits, from: ShapesState = initState(data)): SolveResult<ShapesMove> {
  const budget = { nodes: limits.maxNodes };
  const { placed } = from;
  const aborted = () => budget.nodes < 0;
  let kept: readonly (Placement | null)[] = placed;
  let solution = fill(data, kept, budget);
  for (let i = 0; !solution && !aborted() && i < placed.length; i++) {
    if (placed[i]) solution = fill(data, (kept = replaced(placed, i, null)), budget);
  }
  if (!solution && !aborted()) {
    // Lays them one after another and leaves out what no longer goes with those before.
    solution = fill(data, (kept = initState(data).placed), budget);
    for (let i = 0; solution && i < placed.length; i++) {
      if (!placed[i]) continue;
      const next = replaced(kept, i, placed[i]!);
      const better = fill(data, next, budget);
      if (aborted()) break;
      if (better) [kept, solution] = [next, better];
    }
  }
  if (!solution) return { status: aborted() ? "aborted" : "unsolvable" };
  const wrong = placed.flatMap((at, piece): ShapesMove[] => (at && !kept[piece] ? [{ piece, to: null }] : []));
  return { status: "solved", moves: [...wrong, ...solution.flatMap((to, piece): ShapesMove[] => (kept[piece] ? [] : [{ piece, to }]))] };
}

/** By the number of pieces; that is what makes trying long. */
export const measure = (data: ShapesData): Level => (data.pieces.length <= 5 ? 1 : data.pieces.length <= 8 ? 2 : 3);
