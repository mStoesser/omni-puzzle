import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { randomize, resize, setCell } from "./edit.ts";
import { createDefault, validate } from "./logic.ts";

test("islands are set, changed and cleared", () => {
  const data = setCell(createDefault(), "3", 1, 0);
  assert.equal(data.rows[0], ".3.....");
  assert.equal(setCell(data, "4", 1, 0).rows[0], ".4.....");
  assert.equal(setCell(data, "3", 1, 0).rows[0], ".......");
  assert.equal(setCell(data, ".", 0, 0), data);
  assert.equal(setCell(data, "9", 0, 0), data);
  assert.equal(setCell(data, "1", 7, 0), data);
  assert.deepEqual(resize(data, 5, 5).rows, [".3...", ".....", ".....", ".....", "....."]);
  assert.equal(resize(data, 4, 5), data);
});

test("random boards have exactly one solution", () => {
  for (const [w, h] of [[5, 5], [7, 9], [11, 11]] as const) for (let seed = 0; seed < 5; seed++) validate(randomize(resize(createDefault(), w, h), seeded(seed)));
});
