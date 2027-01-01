import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { randomize } from "./edit.ts";
import { gearsExamples } from "./examples.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import type { GearsData, GearsState, Size } from "./logic.ts";
import { solve } from "./solver.ts";

const limits = { maxNodes: 40_000 }; // as on the server

function length(data: GearsData, from: GearsState = initState(data)): number {
  const result = solve(data, limits, from);
  if (result.status !== "solved") return -1;
  assert.ok(isSolved(data, result.moves.reduce<GearsState>((s, m) => applyMove(data, s, m)!, from)));
  return result.moves.length;
}

/** The fewest moves by trying every state; -1 = impossible. */
function truth(data: GearsData, from: GearsState): number {
  let states = [from];
  const seen = new Set([from.placed]);
  for (let moves = 0; states.length > 0; moves++) {
    const next: GearsState[] = [];
    for (const s of states) {
      if (isSolved(data, s)) return moves;
      data.axles.forEach((_, axle) => {
        for (const size of [0, 1, 2, 3] as const) {
          const child = applyMove(data, s, { axle, size });
          if (!child || seen.has(child.placed)) continue;
          seen.add(child.placed);
          next.push(child);
        }
      });
    }
    states = next;
  }
  return -1;
}

test("examples need the given number of gears, within the server's limit", () => {
  for (const { id, doc } of gearsExamples) assert.equal(length(doc.data), doc.meta.minMoves, id);
});

test("finds the fewest gears (compared with trying everything)", () => {
  const random = seeded(3);
  let detours = 0;
  for (let i = 0; i < 40; i++) {
    const whole = randomize(5 + (i % 3), 5, random);
    if (!whole) continue;
    const data = { ...whole, axles: whole.axles.slice(0, 6) }; // may be impossible without the rest
    assert.equal(length(data), truth(data, initState(data)));
    // From a muddled attempt: always right, and hardly ever longer than needed (only when gears have to swap).
    let state = initState(data);
    for (let k = 0; k < 4; k++) state = applyMove(data, state, { axle: Math.floor(random() * data.axles.length), size: (1 + Math.floor(random() * 3)) as Size }) ?? state;
    const [found, best] = [length(data, state), truth(data, state)];
    assert.ok(best < 0 ? found < 0 : found >= best && found <= best + 2, `${found} instead of ${best}`);
    if (found !== best) detours++;
  }
  assert.ok(detours <= 2);
});

test("gives up at the limit", () => {
  assert.equal(solve(gearsExamples[3]!.doc.data, { maxNodes: 3 }).status, "aborted");
});
