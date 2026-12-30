import { test } from "node:test";
import assert from "node:assert/strict";
import { changeSize, complete, emptyBoard, randomize, setGiven } from "./edit.ts";
import { validate } from "./logic.ts";
import { analyze } from "./solver.ts";

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

test("givens are set, replaced and removed", () => {
  const one = setGiven(emptyBoard(4), "3", 1, 0);
  assert.deepEqual(one.rows, [".3..", "....", "....", "...."]);
  assert.deepEqual(setGiven(one, "2", 1, 0).rows[0], ".2..");
  assert.deepEqual(setGiven(one, "3", 1, 0), emptyBoard(4));
  assert.deepEqual(setGiven(one, ".", 1, 0), emptyBoard(4));
  assert.equal(setGiven(one, ".", 0, 0), one);
  assert.equal(setGiven(one, "1", 4, 0), one);
});

test("sizes go 4, 6, 9", () => {
  const six = changeSize(emptyBoard(4), 1);
  assert.equal(six.rows.length, 6);
  assert.equal(changeSize(six, 1).rows.length, 9);
  assert.equal(changeSize(six, -1).rows.length, 4);
  const nine = emptyBoard(9);
  assert.equal(changeSize(nine, 1), nine);
});

test("complete keeps the givens and ends with exactly one solution", () => {
  const data = setGiven(setGiven(setGiven(emptyBoard(9), "5", 0, 0), "5", 4, 1), "7", 8, 8);
  const done = complete(data, random)!;
  assert.deepEqual([done.rows[0]![0], done.rows[1]![4], done.rows[8]![8]], ["5", "5", "7"]);
  assert.equal(analyze(validate(done)).status, "unique");
  assert.equal(complete({ rows: ["123.", "...4", "....", "...."] }, random), null);
});

test("random boards of every size are playable", () => {
  for (const n of [4, 6, 9]) for (let i = 0; i < 5; i++) validate(randomize(emptyBoard(n), random));
  const givens = randomize(emptyBoard(9), random).rows.join("").replaceAll(".", "").length;
  assert.ok(givens >= 30 && givens < 45, String(givens));
});
