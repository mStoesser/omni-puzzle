import { test } from "node:test";
import assert from "node:assert/strict";
import { cipherExamples } from "./examples.ts";
import { applyMove, initState, isSolved, validate } from "./logic.ts";
import type { CipherData, CipherState } from "./logic.ts";
import { measure, solve } from "./solver.ts";

const limits = { maxNodes: 1 };

test("the examples can be solved, also after wrong guesses", () => {
  for (const { id, doc } of cipherExamples) {
    const data = validate(doc.data);
    let state: CipherState = initState(data);
    if (data.kind !== "shift") for (const [cipher, plain] of [["A", "Q"], ["B", "X"], ["C", "Q"]] as const) state = applyMove(data, state, { cipher, plain }) ?? state;
    const result = solve(data, limits, state);
    assert.ok(result.status === "solved");
    for (const move of result.moves) state = applyMove(data, state, move)!;
    assert.ok(isSolved(data, state), id);
    assert.deepEqual(solve(data, limits, state), { status: "solved", moves: [] });
  }
});

test("the level goes by the amount of text per letter; the examples have all three", () => {
  assert.deepEqual(cipherExamples.map((e) => measure(e.doc.data)), [1, 2, 2, 3, 1, 2, 2, 3]);
  const data: CipherData = { ...cipherExamples[3]!.doc.data, given: "ABDEFGILRST" };
  assert.equal(measure(data), 1);
});
