import { test } from "node:test";
import assert from "node:assert/strict";
import { differencesExamples } from "./examples.ts";
import { applyMove, initState, isSolved, spotsOf } from "./logic.ts";
import type { DifferencesState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

test("one tap for every difference", () => {
  for (const { doc } of differencesExamples) {
    const result = solve(doc.data, { maxNodes: 1 });
    assert.ok(result.status === "solved");
    assert.equal(result.moves.length, spotsOf(doc.data).length);
    let state: DifferencesState = initState();
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state));
  }
});

test("the examples get harder", () => {
  assert.deepEqual(differencesExamples.map((e) => measure(e.doc.data)), [1, 2, 3]);
});
