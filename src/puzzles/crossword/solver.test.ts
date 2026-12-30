import { test } from "node:test";
import assert from "node:assert/strict";
import { crosswordExamples } from "./examples.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import { measure, solve } from "./solver.ts";

test("solve corrects wrong letters first and then fills in the rest", () => {
  for (const { doc } of crosswordExamples) {
    const all = solve(doc.data, { maxNodes: 1 });
    assert.ok(all.status === "solved");
    const { cell } = all.moves.at(-1)!;
    let state = applyMove(doc.data, initState(doc.data), { cell, letter: "Q" })!;
    const result = solve(doc.data, { maxNodes: 1 }, state);
    assert.ok(result.status === "solved");
    assert.equal(result.moves[0]!.cell, cell);
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state));
  }
});

test("the examples get harder", () => {
  assert.deepEqual(crosswordExamples.map((e) => measure(e.doc.data)), [1, 2, 3, 1, 2, 3]);
});
