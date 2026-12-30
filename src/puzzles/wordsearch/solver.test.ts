import { test } from "node:test";
import assert from "node:assert/strict";
import { wordSearchExamples } from "./examples.ts";
import { applyMove, initState, isSolved, validate } from "./logic.ts";
import { measure, solve } from "./solver.ts";

test("the examples can be solved, with a level per set of directions", () => {
  for (const { id, doc } of wordSearchExamples) {
    const data = validate(doc.data);
    let state = initState(data);
    const result = solve(data, { maxNodes: 1 });
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(data, state, move)!;
    assert.ok(isSolved(data, state), id);
  }
  assert.deepEqual(wordSearchExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 3, 1, 2, 3, 3]);
});
