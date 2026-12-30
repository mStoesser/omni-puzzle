import { test } from "node:test";
import assert from "node:assert/strict";
import { watersortExamples } from "./examples.ts";
import { initState, isSolved, validate } from "./logic.ts";
import { solve } from "./solver.ts";

test("there are 3 to 5 examples with unique ids, sorted by difficulty", () => {
  assert.ok(watersortExamples.length >= 3 && watersortExamples.length <= 5);
  assert.equal(new Set(watersortExamples.map((e) => e.id)).size, watersortExamples.length);
  const moves = watersortExamples.map((e) => e.doc.meta.minMoves ?? 0);
  assert.deepEqual(moves, [...moves].sort((a, b) => a - b));
});

for (const { id, doc } of watersortExamples) {
  test(`example ${id} is valid, unsolved at the start, and its minMoves matches the solver`, () => {
    assert.equal(doc.type, "watersort");
    assert.deepEqual(validate(doc.data), doc.data);
    assert.equal(isSolved(doc.data, initState(doc.data)), false);
    // The server's limit: every example gets its minMoves when published.
    const result = solve(doc.data, { maxNodes: 40_000 });
    assert.equal(result.status, "solved");
    if (result.status === "solved") assert.equal(result.moves.length, doc.meta.minMoves);
  });
}
