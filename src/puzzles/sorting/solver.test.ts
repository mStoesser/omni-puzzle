import { test } from "node:test";
import assert from "node:assert/strict";
import { sortingExamples } from "./examples.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import type { SortingState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

test("solves every mode without a mistake, also after a wrong try", () => {
  for (const { id, doc } of sortingExamples) {
    const { data } = doc;
    const size = data.mode === "hidden" ? data.groups[0]!.items.length : 0;
    const wrong = { pairs: [0, 1], order: [2], groups: [0, 1], hidden: Array.from({ length: size }, (_, i) => i + 1) }[data.mode];
    for (const start of [initState(data), applyMove(data, initState(data), { pick: wrong })!]) {
      const result = solve(data, limits, start);
      assert.equal(result.status, "solved");
      if (result.status !== "solved") continue;
      const end = result.moves.reduce<SortingState>((s, m) => applyMove(data, s, m)!, start);
      assert.ok(isSolved(data, end), id);
      assert.equal(end.mistakes, start.mistakes);
      assert.deepEqual(solve(data, limits, end), { status: "solved", moves: [] });
    }
  }
});

test("a lost attempt cannot be solved any more", () => {
  assert.equal(solve(sortingExamples[3]!.doc.data, limits, { done: [], mistakes: 5 }).status, "unsolvable");
});

test("levels", () => {
  assert.deepEqual(sortingExamples.slice(0, 4).map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});
