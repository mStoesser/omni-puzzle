import type { SolveLimits, SolveResult } from "../../core/types.ts";
import { EMPTY, MIRROR, initState, prepare, traceBoard } from "./logic.ts";
import type { LaserData, LaserMove, LaserState } from "./logic.ts";

/**
 * Finds the fewest taps that light every target. A tap flips a rotatable mirror or splitter (cost 1),
 * or places a mirror from the inventory: "/" costs 1 tap, "\\" costs 2 (place, then flip).
 *
 * A change only matters where a beam enters: changing a cell no beam reaches does not change the trace.
 * So a cheapest solution only changes entered cells, and the search only tries those (pruning). Changes are made
 * in the order in which the trace first enters their cells: changing a cell leaves the trace before it untouched
 * (see traceBoard), so every set of changes is built exactly once, and each step only looks at cells after the
 * previous change. Iterative deepening over the cost finds the cheapest solution first. Each trace is one node.
 *
 * `from` (M53): mirrors the player placed can be taken back first (every subset is tried, at most 2³) or turned like
 * others: "/" costs 1 tap, "\\" costs 2 (taken away, then placed again).
 */
export function solve(data: LaserData, limits: SolveLimits, from?: LaserState): SolveResult<LaserMove> {
  const board = prepare(data, from ?? initState(data));
  const { cells, width } = board;
  if (board.targets === 0) return { status: "unsolvable" };
  const turnable = new Uint8Array(cells.length);
  for (const { x, y, cell } of data.cells) {
    if ((cell.kind === "mirror" || cell.kind === "splitter") && cell.rotatable) turnable[y * width + x] = 1;
  }

  // Placed mirrors, with the taps that take each one away ("/" → "\\" → gone) or turn it.
  const placed = Object.keys(from?.placed ?? {}).map((key) => {
    const [x, y] = key.split(",").map(Number) as [number, number];
    const pos = y * width + x;
    const code = cells[pos]!;
    return { pos, code, remove: code === MIRROR ? 2 : 1, turn: code === MIRROR ? 1 : 2 };
  });
  const placedAt = new Map(placed.map((p) => [p.pos, p]));

  let nodes = 0;
  let budgetHit = false; // some branch was cut by the budget, so a larger budget may find more
  let left = (data.inventory ?? 0) - placed.length;
  const changes: { pos: number; taps: number }[] = [];

  // Tries all sets of further changes after order index `after` with total cost ≤ budget.
  function search(budget: number, cost: number, after: number): "solved" | "aborted" | null {
    if (++nodes > limits.maxNodes) return "aborted";
    const trace = traceBoard(board, false);
    if (trace.hitCount === board.targets) return cost === budget ? "solved" : null; // cheaper ones were tried before
    const { order } = trace;
    for (let i = after + 1; i < order.length; i++) {
      const pos = order[i]!;
      const code = cells[pos]!;
      const own = code === EMPTY ? undefined : placedAt.get(pos);
      if (turnable[pos] || own) {
        const taps = own?.turn ?? 1;
        if (cost + taps > budget) {
          budgetHit = true;
          continue;
        }
        cells[pos] = code ^ 1;
        changes.push({ pos, taps });
        const result = search(budget, cost + taps, i);
        if (result) return result;
        changes.pop();
        cells[pos] = code;
      } else if (code === EMPTY && left > 0) {
        for (const taps of [1, 2]) {
          if (cost + taps > budget) {
            budgetHit = true;
            continue;
          }
          cells[pos] = MIRROR | (taps - 1); // 1 tap: "/", 2 taps: "\\"
          left--;
          changes.push({ pos, taps });
          const result = search(budget, cost + taps, i);
          if (result) return result;
          changes.pop();
          left++;
          cells[pos] = EMPTY;
        }
      }
    }
    return null;
  }

  /** Every subset of the placed mirrors taken away, then the search on what is left. */
  function searchPlaced(budget: number): "solved" | "aborted" | null {
    for (let subset = 0; subset < 1 << placed.length; subset++) {
      const removed = placed.filter((_, i) => subset & (1 << i));
      const cost = removed.reduce((sum, p) => sum + p.remove, 0);
      if (cost > budget) {
        budgetHit = true;
        continue;
      }
      for (const p of removed) {
        cells[p.pos] = EMPTY;
        changes.push({ pos: p.pos, taps: p.remove });
      }
      left += removed.length;
      const result = search(budget, cost, -1);
      if (result) return result;
      left -= removed.length;
      for (const p of removed) cells[p.pos] = p.code;
      changes.length = 0;
    }
    return null;
  }

  for (let budget = 0; ; budget++) {
    budgetHit = false;
    const result = searchPlaced(budget);
    if (result === "aborted") return { status: "aborted" };
    if (result === "solved") {
      const moves: LaserMove[] = [];
      for (const { pos, taps } of changes) {
        const move = { x: pos % width, y: Math.floor(pos / width) };
        for (let t = 0; t < taps; t++) moves.push({ ...move });
      }
      return { status: "solved", moves };
    }
    if (!budgetHit) return { status: "unsolvable" };
  }
}
