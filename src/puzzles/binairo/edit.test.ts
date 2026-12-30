import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { changeSize, complete, emptyBoard, randomize, setGiven } from "./edit.ts";
import { validate } from "./logic.ts";
import { measure } from "./solver.ts";

test("givens are set, replaced and removed", () => {
  const one = setGiven(emptyBoard(4), "1", 1, 0);
  assert.equal(one.rows[0], ".1..");
  assert.equal(setGiven(one, "0", 1, 0).rows[0], ".0..");
  assert.deepEqual(setGiven(one, "1", 1, 0), emptyBoard(4));
  assert.equal(setGiven(one, ".", 0, 0), one);
  assert.equal(setGiven(one, "1", 4, 0), one);
});

test("sizes go in steps of two", () => {
  assert.equal(changeSize(emptyBoard(4), 1).rows.length, 6);
  assert.equal(changeSize(emptyBoard(12), -1).rows.length, 10);
  const big = emptyBoard(12);
  assert.equal(changeSize(big, 1), big);
});

test("complete keeps the givens and respects the level", () => {
  const data = setGiven(setGiven(emptyBoard(8), "1", 0, 0), "1", 1, 0);
  for (const hardest of [1, 2, 3] as const) {
    const done = validate(complete(data, seeded(hardest), hardest)!);
    assert.equal(done.rows[0]!.slice(0, 2), "11");
    assert.ok(measure(done) <= hardest);
  }
  assert.equal(complete({ rows: [".11.", ".11.", "....", "...."] }, seeded(1)), null);
});

test("random boards of every size are playable", () => {
  for (const n of [4, 6, 8, 10, 12]) validate(randomize(emptyBoard(n), seeded(n)));
});
