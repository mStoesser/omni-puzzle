import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { resize } from "./edit.ts";
import { slidingExamples } from "./examples.ts";
import { applyMove, createDefault, goalOf, initState, isSolved } from "./logic.ts";
import type { SlidingState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

test("every board of every size is solved, and any state on the way needs just the rest", () => {
  for (const [w, h] of [[3, 3], [4, 3], [3, 5], [4, 4], [5, 5]] as const) {
    for (let i = 0; i < 12; i++) {
      const data = resize(createDefault(), w, h, seeded(i));
      const result = solve(data, limits);
      assert.ok(result.status === "solved");
      let state: SlidingState = initState(data);
      for (const [k, move] of result.moves.entries()) {
        state = applyMove(data, state, move)!;
        if (k % 17 === 0) assert.deepEqual(solve(data, limits, state), { status: "solved", moves: result.moves.slice(k + 1) });
      }
      assert.ok(isSolved(data, state));
    }
  }
  assert.deepEqual(solve({ width: 3, height: 3, start: [2, 1, 3, 4, 5, 6, 7, 8, 0] }, limits), { status: "unsolvable" });
  assert.deepEqual(solve({ width: 3, height: 3, start: goalOf(9) }, limits), { status: "solved", moves: [] });
});

test("the examples have every level", () => {
  assert.deepEqual(slidingExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 3]);
});
