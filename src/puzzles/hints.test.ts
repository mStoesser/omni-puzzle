import { test } from "node:test";
import assert from "node:assert/strict";
import { examples } from "./index.ts";
import { rulesRegistry } from "./rules.ts";
import type { AnyPuzzleRules } from "../core/types.ts";
import { LIMITS as LASER } from "./laser/logic.ts";
import type { LaserData, LaserState } from "./laser/logic.ts";
import { solve as solveLaser } from "./laser/solver.ts";
import { applyMove as laserMove, initState as laserStart } from "./laser/logic.ts";

// M53: every solver also starts from a state of a running attempt.
const limits = { maxNodes: 200_000 };

function play(rules: AnyPuzzleRules, data: unknown, state: unknown, moves: readonly unknown[]): unknown {
  return moves.reduce((s, move) => {
    const next = rules.applyMove(data, s, move);
    assert.notEqual(next, null, `${rules.id}: move ${JSON.stringify(move)} refused`);
    return next;
  }, state);
}

test("from the middle of a shortest solution, exactly the rest is missing", () => {
  for (const { id, doc } of examples) {
    const rules = rulesRegistry.get(doc.type)!;
    if (!rules.solve) continue;
    const whole = rules.solve(doc.data, limits);
    assert.equal(whole.status, "solved", id);
    if (whole.status !== "solved") continue;
    const half = Math.floor(whole.moves.length / 2);
    const middle = play(rules, doc.data, rules.initState(doc.data), whole.moves.slice(0, half));
    const before = JSON.stringify(middle);
    const rest = rules.solve(doc.data, limits, middle);
    assert.equal(JSON.stringify(middle), before, `${id}: the state must not change`);
    assert.equal(rest.status, "solved", id);
    if (rest.status !== "solved") continue;
    assert.equal(rest.moves.length, whole.moves.length - half, id);
    assert.ok(rules.isSolved(doc.data, play(rules, doc.data, middle, rest.moves)), id);
  }
});

test("a detour is solved too, and a solved state needs no move", () => {
  for (const { id, doc } of examples) {
    const rules = rulesRegistry.get(doc.type)!;
    if (doc.type !== "lightsout" && doc.type !== "pipes" && doc.type !== "laser") continue;
    // A few taps all over the board; refused ones are skipped.
    let state = rules.initState(doc.data);
    for (let i = 0; i < 12; i++) state = rules.applyMove(doc.data, state, { x: (i * 5) % 7, y: (i * 3) % 5 }) ?? state;
    const result = rules.solve!(doc.data, limits, state);
    assert.equal(result.status, "solved", id);
    if (result.status !== "solved") continue;
    const end = play(rules, doc.data, state, result.moves);
    assert.ok(rules.isSolved(doc.data, end), id);
    assert.deepEqual(rules.solve!(doc.data, limits, end), { status: "solved", moves: [] }, id);
  }
});

test("laser: mirrors the player placed are turned, taken back or kept, in the fewest taps", () => {
  // Compared with a breadth-first search over the taps themselves.
  const data: LaserData = {
    width: 4, height: 4, inventory: 2,
    cells: [
      { x: 0, y: 0, cell: { kind: "emitter", dir: "E" } },
      { x: 3, y: 3, cell: { kind: "target" } },
      { x: 1, y: 2, cell: { kind: "wall" } },
    ],
  };
  assert.ok(data.inventory! <= LASER.maxInventory);
  const taps = Array.from({ length: 16 }, (_, i) => ({ x: i % 4, y: Math.floor(i / 4) }));
  const rules = rulesRegistry.get("laser")!;
  const shortest = (from: LaserState) => {
    let frontier = [from];
    const seen = new Set<string>();
    for (let depth = 0; frontier.length > 0; depth++) {
      const next: LaserState[] = [];
      for (const s of frontier) {
        if (rules.isSolved(data, s)) return depth;
        for (const tap of taps) {
          const child = laserMove(data, s, tap);
          const key = child && JSON.stringify(Object.entries(child.placed).sort());
          if (child && !seen.has(key!)) {
            seen.add(key!);
            next.push(child);
          }
        }
      }
      frontier = next;
    }
    return -1;
  };
  let checked = 0;
  for (let a = 0; a < 16; a++) {
    for (let b = 0; b < 16; b += 3) {
      let state = laserStart(data);
      for (const tap of [taps[a]!, taps[b]!, ...(a % 2 ? [taps[a]!] : [])]) state = laserMove(data, state, tap) ?? state;
      const result = solveLaser(data, limits, state);
      assert.equal(result.status, "solved");
      if (result.status !== "solved") continue;
      assert.ok(rules.isSolved(data, play(rules, data, state, result.moves)));
      assert.equal(result.moves.length, shortest(state), JSON.stringify(state.placed));
      checked++;
    }
  }
  assert.ok(checked > 50);
});
