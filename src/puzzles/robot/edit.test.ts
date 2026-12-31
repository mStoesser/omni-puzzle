import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTool, isTool, resize, setSlots } from "./edit.ts";
import { createDefault, parseDraft } from "./logic.ts";

const data = createDefault(); // start at 0,4 facing north

test("walls, goals and the eraser", () => {
  const walled = applyTool(data, "wall", 1, 0);
  assert.equal(walled.cells[1], "#");
  assert.equal(applyTool(walled, "wall", 1, 0), walled);
  assert.equal(applyTool(applyTool(walled, "goal", 1, 0), "erase", 1, 0).cells, data.cells);
  assert.equal(applyTool(data, "erase", 1, 1), data);
  assert.equal(applyTool(data, "wall", 5, 0), data);
});

test("the start moves, clears its cell, and turns when tapped again", () => {
  const moved = applyTool(data, "start", 3, 0);
  assert.deepEqual(moved.start, { x: 3, y: 0, dir: "N" });
  assert.equal(moved.cells[3], ".");
  const turned = applyTool(moved, "start", 3, 0);
  assert.equal(turned.start!.dir, "E");
  assert.equal(parseDraft(turned).start!.dir, "E");
  for (const tool of ["wall", "goal", "erase"] as const) assert.ok(!("start" in parseDraft(applyTool(data, tool, 0, 4))));
  assert.equal(applyTool(applyTool(data, "erase", 0, 4), "start", 1, 1).start!.dir, "N");
});

test("resize keeps what fits", () => {
  const small = parseDraft(resize(data, 4, 3));
  assert.equal(small.cells, "...G...#....".slice(0, 4) + data.cells.slice(5, 9) + data.cells.slice(10, 14));
  assert.ok(!("start" in small));
  assert.deepEqual(resize(resize(data, 7, 7), 5, 5), data);
  assert.equal(resize(data, 5, 5), data);
  assert.equal(resize(data, 99, 1).width, 10);
});

test("slots stay within their limits", () => {
  assert.deepEqual(setSlots(data, 1, 5).slots, [8, 5, 0]);
  assert.deepEqual(setSlots(data, 0, 0).slots, [1, 0, 0]);
  assert.deepEqual(setSlots(data, 2, 99).slots, [8, 0, 8]);
  assert.equal(setSlots(data, 0, 8), data);
  assert.ok(isTool("start") && !isTool("x"));
});
