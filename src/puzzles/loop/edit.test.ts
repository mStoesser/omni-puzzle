import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { allNumbers, borderOf, numbersFor, paintArea, randomArea, randomize, resize, setCell } from "./edit.ts";
import { createDefault, validate } from "./logic.ts";
import { analyze } from "./solver.ts";

test("numbers are set, changed and cleared", () => {
  const data = setCell(createDefault(), "0", 1, 0);
  assert.equal(data.rows[0], ".0....");
  assert.equal(setCell(data, "0", 1, 0).rows[0], "......");
  assert.equal(setCell(data, "2", 1, 0).rows[0], ".2....");
  for (const [tool, x] of [[".", 0], ["4", 0], ["1", 6]] as const) assert.equal(setCell(data, tool, x, 0), data);
});

test("the shape is painted, resized and has one border", () => {
  const data = paintArea(createDefault(), [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 9, y: 0 }], true);
  assert.equal(data.area![0], "##....");
  assert.equal(paintArea(data, [{ x: 0, y: 0 }], true), data);
  assert.deepEqual(resize(paintArea(data, [{ x: 0, y: 0 }], false), 4, 4).area, [".#..", "....", "....", "...."]);
  assert.ok(borderOf(["##..", ".#..", "....", "...."]));
  assert.equal(borderOf(["#...", ".#..", "....", "...."]), null, "touching at a corner");
  assert.equal(borderOf(["###.", "#.#.", "###.", "...."]), null, "a hole");
  assert.equal(borderOf(["#.#.", "....", "....", "...."]), null, "two parts");
  assert.equal(borderOf(["....", "....", "....", "...."]), null, "nothing");
});

test("numbers for a shape leave only this shape; random boards too", () => {
  const area = ["####", "#...", "##..", "...."];
  const data = validate(numbersFor(area, seeded(1)));
  assert.equal(analyze(data).solutions[0], borderOf(area));
  const full = allNumbers(area)!;
  data.rows.forEach((row, y) => [...row].forEach((c, x) => assert.ok(c === "." || c === full.rows[y]![x])));
  for (let seed = 0; seed < 10; seed++) assert.ok(borderOf(randomArea(4 + (seed % 7), 10 - (seed % 5), seeded(seed))));
  for (const n of [4, 7, 10]) validate(randomize(resize(createDefault(), n, n), seeded(n)));
});
