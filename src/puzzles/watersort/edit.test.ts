import { test } from "node:test";
import assert from "node:assert/strict";
import { applyTool, randomize, setGlasses, setSize } from "./edit.ts";
import { parseDraft, validate } from "./logic.ts";
import type { WaterData } from "./logic.ts";
import { solve } from "./solver.ts";

const data: WaterData = { size: 3, glasses: ["ab", "", "ccc"] };

test("colors are added on top or replaced, the eraser lets the rest sink", () => {
  assert.deepEqual(applyTool(data, "d", 0, 2).glasses, ["abd", "", "ccc"]);
  assert.deepEqual(applyTool(data, "d", 1, 2).glasses, ["ab", "d", "ccc"], "falls to the bottom");
  assert.deepEqual(applyTool(data, "d", 0, 0).glasses, ["db", "", "ccc"]);
  assert.deepEqual(applyTool(data, "erase", 0, 0).glasses, ["b", "", "ccc"]);
  assert.deepEqual(data.glasses, ["ab", "", "ccc"]);
  for (const same of [applyTool(data, "a", 0, 0), applyTool(data, "erase", 0, 2), applyTool(data, "a", 5, 0), applyTool(data, "a", 0, 3)]) assert.equal(same, data);
});

test("more or fewer glasses and portions", () => {
  assert.deepEqual(setGlasses(data, 5).glasses, ["ab", "", "ccc", "", ""]);
  assert.deepEqual(setGlasses(setGlasses(data, 5), 3), data);
  assert.equal(setGlasses(data, 2), data);
  assert.deepEqual(setSize(data, 2), { size: 2, glasses: ["ab", "", "cc"] });
  assert.equal(setSize(data, 3), data);
  parseDraft(setSize(setGlasses(data, 99), 99));
});

test("random water is playable and can be solved, for every number of glasses", () => {
  let n = 1;
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (const [size, count] of [[2, 3], [4, 3], [6, 3], [2, 4], [4, 7], [6, 12]] as const) {
    const mixed = randomize({ size, glasses: Array<string>(count).fill("") }, random);
    assert.deepEqual([mixed.size, mixed.glasses.length], [size, count]);
    assert.equal(solve(validate(mixed), { maxNodes: 40_000 }).status, "solved");
  }
});
