import { test } from "node:test";
import assert from "node:assert/strict";
import { seeded } from "../../core/random.ts";
import { applyTool, clear, randomize, resize, setStock } from "./edit.ts";
import { LIMITS, createDefault, findProblems, initState, parseDraft } from "./logic.ts";
import type { GearsData } from "./logic.ts";
import { solve } from "./solver.ts";

const start = createDefault(); // drive at 1,2, goal at 6,2
const at = (d: GearsData, x: number, y: number) => d.gears.find((g) => g.x === x && g.y === y);

test("axles come and go with a tap", () => {
  const d = applyTool(start, "axle", { x: 3, y: 2 });
  assert.deepEqual(d.axles, [{ x: 3, y: 2 }]);
  assert.deepEqual(applyTool(d, "axle", { x: 3, y: 2 }).axles, []);
  assert.equal(at(applyTool(start, "axle", { x: 6, y: 2 }), 6, 2), undefined); // replaces a gear
  assert.deepEqual(applyTool(d, "goal", { x: 3, y: 2 }).axles, []); // and the other way round
  let many: GearsData = { ...start, width: 10, height: 10 };
  for (let i = 0; i < 20; i++) many = applyTool(many, "axle", { x: i % 10, y: 5 + Math.floor(i / 10) });
  assert.equal(many.axles.length, LIMITS.maxAxles);
});

test("there is one drive; a second tap turns it round", () => {
  const moved = applyTool(start, "drive", { x: 3, y: 4 });
  assert.equal(moved.gears.filter((g) => g.kind === "drive").length, 1);
  assert.equal(at(moved, 3, 4)?.kind, "drive");
  assert.deepEqual(at(applyTool(start, "drive", { x: 1, y: 2 }), 1, 2), { x: 1, y: 2, size: 1, kind: "drive", spin: -1 });
  const swapped = applyTool(start, "drive", { x: 6, y: 2 }); // the goal becomes the drive
  assert.deepEqual([at(swapped, 6, 2)?.kind, at(swapped, 1, 2)?.kind], ["drive", "fixed"]);
  assert.deepEqual(at(applyTool(start, "goal", { x: 6, y: 2 }), 6, 2), { x: 6, y: 2, size: 1, kind: "goal", spin: -1 });
  assert.deepEqual(at(applyTool(start, "fixed", { x: 6, y: 2 }), 6, 2), { x: 6, y: 2, size: 1, kind: "fixed" });
  for (const d of [moved, swapped]) assert.deepEqual(parseDraft(d), d);
});

test("size and eraser also work on the body of a gear", () => {
  const two = applyTool(start, "size", { x: 1, y: 2 });
  assert.equal(at(two, 1, 2)?.size, 2);
  const three = applyTool(two, "size", { x: 2, y: 2 });
  assert.equal(at(three, 1, 2)?.size, 3);
  assert.equal(at(applyTool(three, "size", { x: 1, y: 2 }), 1, 2)?.size, 1);
  assert.equal(at(applyTool(three, "erase", { x: 1, y: 4 }), 1, 2), undefined);
  assert.equal(applyTool(start, "erase", { x: 3, y: 3 }), start);
  assert.equal(applyTool(start, "size", { x: 3, y: 3 }), start);
});

test("size of the board, stock, clearing", () => {
  assert.deepEqual(resize(start, 5, 5).gears.map((g) => g.kind), ["drive"]);
  assert.deepEqual(setStock(start, 3, 2).stock, [1, 1, 2]);
  assert.equal(setStock(start, 1, 1), start);
  assert.deepEqual(clear(start).gears.map((g) => g.kind), ["drive"]);
});

test("random boards are sound and solvable", () => {
  const random = seeded(7);
  let found = 0;
  for (let i = 0; i < 30; i++) {
    const d = randomize(4 + (i % 7), 4 + (i % 5), random);
    if (!d) continue;
    found++;
    assert.deepEqual(parseDraft(d), d);
    assert.deepEqual(findProblems(d), []);
    assert.equal(solve(d, { maxNodes: 40_000 }, initState(d)).status, "solved");
  }
  assert.ok(found > 25);
});
