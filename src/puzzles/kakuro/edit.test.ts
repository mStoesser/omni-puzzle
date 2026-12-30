import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { complete, differing, emptyBoard, paint, randomCells, randomize, resize, shuffleDigits, solutionOf, toggleGiven } from "./edit.ts";
import { createDefault, parseDraft, runsOf, validate } from "./logic.ts";

const random = seeded(9);
const block = (w: number, h: number) => Array.from({ length: w * h }, (_, i) => ({ x: 1 + (i % w), y: 1 + Math.floor(i / w) }));

test("cells are painted, the border stays black, the sums fit the digits", () => {
  const empty = emptyBoard(5, 5);
  assert.equal(paint(empty, [{ x: 0, y: 2 }, { x: 2, y: 0 }, { x: 9, y: 9 }], ".", random), empty);
  const data = paint(empty, block(3, 2), ".", random);
  assert.deepEqual(data.rows, ["#####", "#...#", "#...#", "#####", "#####"]);
  assert.deepEqual(parseDraft(data), data);
  const solution = solutionOf(data);
  assert.deepEqual(runsOf(data).map((r) => r.cells.reduce((a, c) => a + Number(solution[c]), 0)), [...data.across, ...data.down]);
  const less = paint(data, [{ x: 3, y: 2 }], "#", random);
  assert.equal(solutionOf(less).slice(5, 10), solution.slice(5, 10), "the other digits stay");
  assert.deepEqual(toggleGiven(data, 1, 1).rows[1], `#${solution[6]}..#`);
  assert.deepEqual(toggleGiven(toggleGiven(data, 1, 1), 1, 1).rows, data.rows);
  assert.equal(toggleGiven(data, 0, 0), data);
  assert.deepEqual(resize(data, 4, 6, random).rows, ["####", "#...", "#...", "####", "####", "####"]);
  assert.equal(resize(data, 10, 5, random), data);
});

test("complete leads to exactly one solution", () => {
  for (let i = 0; i < 6; i++) {
    const data = shuffleDigits(paint(emptyBoard(6, 6), block(3 + (i % 3), 3), ".", random), random);
    const done = complete(data, random)!;
    validate(done);
    assert.deepEqual(differing(done), []);
  }
  assert.equal(complete(emptyBoard(5, 5), random), null);
  const fine = createDefault();
  assert.equal(complete(fine, random), fine);
});

test("random boards: every cell belongs to two runs", () => {
  for (const n of [4, 6, 9]) {
    const rows = randomCells(n, n, random);
    const cells = rows.join("");
    [...cells].forEach((c, i) => assert.ok(c === "#" || runsOf({ rows }).filter((r) => r.cells.includes(i)).length === 2));
  }
  for (const [w, h] of [[4, 5], [6, 6], [8, 7]] as const) validate(randomize(w, h, random));
});
