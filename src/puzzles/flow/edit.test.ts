import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTool, nextColor, randomize, resize } from "./edit.ts";
import { parseDraft, validate } from "./logic.ts";
import type { FlowData } from "./logic.ts";
import { solve } from "./solver.ts";

const empty: FlowData = { rows: ["...", "...", "..."] };

test("dots come in pairs: the second completes a color, then the next one starts", () => {
  let data = empty;
  for (const [x, y] of [[0, 0], [2, 0], [0, 1]] as const) data = applyTool(data, "dot", x, y);
  assert.deepEqual(data.rows, ["a.a", "b..", "..."]);
  // Removing a dot of "a": the next dot belongs to "a" again.
  data = applyTool(data, "dot", 2, 0);
  assert.equal(nextColor(data), "a");
  assert.deepEqual(empty.rows, ["...", "...", "..."]);
});

test("no further dot when all colors are used", () => {
  const full: FlowData = { rows: ["abcde", "fghij", "abcde", "fghij", "....."] };
  assert.equal(nextColor(full), null);
  assert.equal(applyTool(full, "dot", 0, 4), full);
});

test("walls and eraser", () => {
  const wall = applyTool(empty, "wall", 1, 1);
  assert.deepEqual(wall.rows, ["...", ".#.", "..."]);
  assert.equal(applyTool(wall, "wall", 1, 1), wall, "painting over a wall keeps it");
  assert.deepEqual(applyTool(wall, "wall", 1, 1, true), empty);
  assert.deepEqual(applyTool(wall, "erase", 1, 1), empty);
  assert.equal(applyTool(empty, "erase", 1, 1), empty);
  assert.equal(applyTool(empty, "wall", 3, 0), empty);
});

test("resize cuts and fills", () => {
  const data: FlowData = { rows: ["a.a", ".#.", "b.b"] };
  assert.deepEqual(resize(data, 4, 3).rows, ["a.a.", ".#..", "b.b."]);
  assert.equal(resize(data, 3, 2), data, "not below the minimum");
  parseDraft(resize({ rows: ["a..a", "....", "...."] }, 3, 3));
});

test("a random board keeps the size and can be solved", () => {
  let n = 0;
  const random = () => (n = (n * 16807 + 11) % 2147483647) / 2147483647;
  for (const [w, h] of [[3, 3], [5, 6], [9, 9]] as const) {
    const data = randomize(resize(empty, w, h), random);
    assert.deepEqual([data.rows[0]!.length, data.rows.length], [w, h]);
    assert.equal(solve(validate(data), { maxNodes: 40_000 }).status, "solved");
  }
});
