import { test } from "node:test";
import assert from "node:assert/strict";
import { hanoiExamples } from "./examples.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import type { HanoiData } from "./logic.ts";
import { solve } from "./solver.ts";

const limits = { maxNodes: 40_000 };

const moves = (data: HanoiData) => {
  const result = solve(data, limits);
  assert.ok(result.status === "solved");
  const end = result.moves.reduce((s, m) => applyMove(data, s, m)!, initState(data));
  assert.ok(isSolved(data, end));
  return result.moves.length;
};

test("the known numbers of moves with three and four pegs", () => {
  assert.deepEqual([2, 3, 4, 5, 6, 7].map((n) => moves({ pegs: 3, start: "0".repeat(n), goal: "2".repeat(n) })), [3, 7, 15, 31, 63, 127]);
  assert.deepEqual([2, 3, 4, 5, 6, 7].map((n) => moves({ pegs: 4, start: "0".repeat(n), goal: "3".repeat(n) })), [3, 5, 9, 13, 17, 25]);
});

test("the moves of the examples; the limit is kept", () => {
  assert.deepEqual(hanoiExamples.map((e) => moves(e.doc.data)), [7, 15, 17, 54]);
  assert.deepEqual(solve(hanoiExamples[3]!.doc.data, { maxNodes: 20 }), { status: "aborted" });
});
