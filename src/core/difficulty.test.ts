import { test } from "node:test";
import assert from "node:assert/strict";
import { examples } from "../puzzles/index.ts";
import { rulesRegistry } from "../puzzles/rules.ts";
import { levelFromMoves, levelFromRating, measuredLevel, minMovesOf } from "./difficulty.ts";

test("levelFromMoves uses the type's thresholds", () => {
  const rush = rulesRegistry.get("rushhour")!;
  assert.deepEqual([3, 8, 9, 20, 21].map((m) => levelFromMoves(rush, m)), [1, 1, 2, 2, 3]);
  assert.equal(levelFromMoves(rulesRegistry.get("quiz")!, 3), null);
});

test("every type with a solver has levels or measures the difficulty itself", () => {
  for (const rules of rulesRegistry.all()) assert.equal(rules.solve !== undefined, rules.levels !== undefined || rules.measure !== undefined, rules.id);
});

test("a type that measures itself has a level but no minimal move count", () => {
  const solved = { status: "solved" as const, moves: Array(51).fill(0) };
  const sudoku = rulesRegistry.get("sudoku")!;
  const data = examples.find((e) => e.id === "sudoku-4")!.doc.data;
  assert.equal(minMovesOf(sudoku, solved), null);
  assert.equal(measuredLevel(sudoku, data, solved), 2);
  const rush = rulesRegistry.get("rushhour")!;
  assert.equal(minMovesOf(rush, solved), 51);
  assert.equal(measuredLevel(rush, {}, solved), 3);
  assert.equal(measuredLevel(rush, {}, { status: "aborted" }), null);
  assert.equal(measuredLevel(rulesRegistry.get("quiz")!, {}, null), null);
});

test("the examples span more than one level", () => {
  const levels = examples
    .filter((e) => e.doc.meta.minMoves !== undefined)
    .map((e) => levelFromMoves(rulesRegistry.get(e.doc.type)!, e.doc.meta.minMoves!));
  assert.ok(new Set(levels).size >= 2);
});

test("levelFromRating", () => {
  assert.deepEqual([1, 2.4, 2.5, 3.4, 3.5, 5].map(levelFromRating), [1, 1, 2, 2, 3, 3]);
});
