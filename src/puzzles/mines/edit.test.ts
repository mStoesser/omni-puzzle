import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { randomize, resize, setCell, usualMines } from "./edit.ts";
import { createDefault, mineCount, validate } from "./logic.ts";

test("mines are switched, the start moves and clears its cell", () => {
  let data = setCell(createDefault(), "*", 3, 1);
  assert.equal(data.rows[1], "...*....");
  assert.equal(setCell(data, "*", 3, 1).rows[1], "........");
  assert.equal(setCell(data, ".", 0, 0), data);
  assert.equal(setCell(data, "*", 8, 0), data);
  data = setCell(data, "start", 3, 1);
  assert.deepEqual([data.start, data.rows[1]], [11, "........"]);
  assert.equal(setCell(data, "start", 3, 1), data);
});

test("resizing keeps mines and start inside", () => {
  const data = setCell(setCell(createDefault(), "*", 1, 1), "start", 7, 7);
  const small = resize(data, 5, 6);
  assert.deepEqual([small.rows.length, small.rows[1], small.start], [6, ".*...", 29]);
  assert.equal(resize(data, 4, 6), data);
});

test("random boards need no guessing and have as many mines as wanted", () => {
  for (const [w, h] of [[5, 5], [8, 6], [12, 12]] as const) {
    for (let i = 0; i < 5; i++) {
      const data = validate(randomize(resize(createDefault(), w, h), seeded(i))!);
      assert.equal(mineCount(data), usualMines(w * h));
      assert.equal(mineCount(validate(randomize(data, seeded(i), 4)!)), 4);
    }
  }
});
