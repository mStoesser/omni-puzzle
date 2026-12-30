import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { classic, putDisc, randomize, setDiscs, setPegs } from "./edit.ts";
import { createDefault, validate } from "./logic.ts";

test("discs, their number and the pegs", () => {
  const data = putDisc(createDefault(), "start", 1, 2);
  assert.equal(data.start, "0200");
  assert.equal(putDisc(data, "start", 1, 2), data);
  assert.equal(putDisc(data, "goal", 1, 3), data);
  assert.equal(putDisc(data, "goal", 4, 0), data);
  assert.deepEqual(setDiscs(data, 6), { pegs: 3, start: "020000", goal: "222222" });
  assert.deepEqual(setDiscs(data, 2), { pegs: 3, start: "02", goal: "22" });
  assert.equal(setDiscs(data, 8), data);
  const four = classic(setPegs(data, 4));
  assert.deepEqual(four, { pegs: 4, start: "0000", goal: "3333" });
  assert.deepEqual(setPegs(four, 3), createDefault());
  assert.equal(setPegs(four, 5), four);
});

test("random positions differ", () => {
  for (let seed = 0; seed < 10; seed++) validate(randomize(setDiscs(createDefault(), 2 + (seed % 6)), seeded(seed)));
});
