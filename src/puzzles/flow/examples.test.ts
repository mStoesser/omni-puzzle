import { test } from "node:test";
import assert from "node:assert/strict";
import { flowExamples } from "./examples.ts";
import { initState, isSolved, validate } from "./logic.ts";
import { hasUniqueSolution, solve } from "./solver.ts";

test("there are 3 to 5 examples with unique ids", () => {
  assert.ok(flowExamples.length >= 3 && flowExamples.length <= 5);
  const ids = flowExamples.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

for (const { id, doc } of flowExamples) {
  test(`example ${id} is valid, unsolved at the start, and its minMoves matches the solver`, () => {
    assert.equal(doc.type, "flow");
    assert.deepEqual(validate(doc.data), doc.data);
    assert.equal(isSolved(doc.data, initState(doc.data)), false);
    // The server's limit: every example gets its minMoves when published.
    const result = solve(doc.data, { maxNodes: 40_000 });
    assert.equal(result.status, "solved");
    if (result.status === "solved") assert.equal(result.moves.length, doc.meta.minMoves);
    assert.equal(hasUniqueSolution(doc.data, { maxNodes: 40_000 }), true);
  });
}

test("examples are sorted by difficulty", () => {
  const moves = flowExamples.map((e) => e.doc.meta.minMoves ?? 0);
  assert.deepEqual(moves, [...moves].sort((a, b) => a - b));
});
