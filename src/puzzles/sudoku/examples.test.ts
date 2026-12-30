import { test } from "node:test";
import assert from "node:assert/strict";
import { sudokuExamples } from "./examples.ts";
import { initState, isSolved, validate } from "./logic.ts";

test("there are 3 to 5 examples with unique ids", () => {
  assert.ok(sudokuExamples.length >= 3 && sudokuExamples.length <= 5);
  assert.equal(new Set(sudokuExamples.map((e) => e.id)).size, sudokuExamples.length);
});

for (const { id, doc } of sudokuExamples) {
  test(`example ${id} has exactly one solution and is unsolved at the start`, () => {
    assert.equal(doc.type, "sudoku");
    assert.deepEqual(validate(doc.data), doc.data);
    assert.equal(isSolved(doc.data, initState(doc.data)), false);
  });
}
