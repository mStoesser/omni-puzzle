import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { kenkenExamples } from "./examples.ts";
import { applyMove, initState, isSolved } from "./logic.ts";
import { measure, solve } from "./solver.ts";

test("solve corrects wrong digits and fills the rest", () => {
  const random = seeded(6);
  for (const { id, doc } of kenkenExamples) {
    const n = doc.data.cages.length;
    let state = initState(doc.data);
    for (let i = 0; i < 12; i++) state = applyMove(doc.data, state, { cell: Math.floor(random() * n * n), digit: 1 + Math.floor(random() * n) }) ?? state;
    const result = solve(doc.data, { maxNodes: 1 }, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(doc.data, state, move)!;
    assert.ok(isSolved(doc.data, state), id);
  }
});

test("the examples get harder", () => {
  assert.deepEqual(kenkenExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3]);
});
